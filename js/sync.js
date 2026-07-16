// ════════════════════════════════════════════════════════════════════════════
//  sync.js — Firebase Firestore real-time sync
// ════════════════════════════════════════════════════════════════════════════

let db            = null;   // Firestore instance
let fbAuth        = null;   // Firebase Auth instance
let syncUnsub     = null;   // Unsubscribe function for onSnapshot listener
let syncTimer     = null;   // Debounce timer for writes
let lastWriteTime = 0;      // Timestamp of our last successful write

let slotsUnsub     = null;  // Unsubscribe for slots real-time listener
let slotsTimer     = null;  // Debounce timer for slots writes
let slotsWriteTime = 0;     // Timestamp of our last successful slots write

// ── Initialisation ────────────────────────────────────────────────────────────

function fbConfigured() {
  return FIREBASE_CONFIG.apiKey && !FIREBASE_CONFIG.apiKey.includes('YOUR_');
}

function fbInit() {
  if (!fbConfigured()) return false;
  try {
    if (!firebase.apps.length) firebase.initializeApp(FIREBASE_CONFIG);
    db     = firebase.firestore();
    fbAuth = firebase.auth();
    // Enable offline persistence (data survives a reload when offline)
    db.enablePersistence({ synchronizeTabs: true }).catch(() => {});
    return true;
  } catch (e) {
    console.warn('Firebase init failed:', e);
    db = null; fbAuth = null;
    return false;
  }
}

/**
 * Sign in anonymously so Firestore rules can require `request.auth != null`.
 * This means someone who steals the config from View Source still can't hit
 * the Firestore REST API raw — they need to authenticate via the SDK first.
 */
async function fbSignIn() {
  if (!fbAuth) return false;
  try {
    if (!fbAuth.currentUser) await fbAuth.signInAnonymously();
    return true;
  } catch (e) {
    console.warn('Anonymous auth failed:', e);
    return false;
  }
}

function getWriterId() {
  return (fbAuth && fbAuth.currentUser) ? fbAuth.currentUser.uid : null;
}

// ── Sync status UI ────────────────────────────────────────────────────────────

function setSyncUI(state, detail = '') {
  const dot = document.getElementById('sync-dot');
  const lbl = document.getElementById('sync-label');
  if (!dot || !lbl) return;
  const map = {
    local:   { cls: 'local',   text: t('sync_local')            },
    syncing: { cls: 'syncing', text: t('sync_syncing')          },
    synced:  { cls: 'synced',  text: detail || t('sync_synced') },
    error:   { cls: 'error',   text: t('sync_error')            },
    offline: { cls: 'offline', text: t('sync_offline')          },
  };
  const c = map[state] || map.local;
  dot.className  = 'sync-dot ' + c.cls;
  lbl.textContent = c.text;
}

// ── Wines write ───────────────────────────────────────────────────────────────

async function syncToFirestore() {
  if (!db) return;
  setSyncUI('syncing');
  try {
    await fbSignIn();
    const payload = { wines, updatedAt: Date.now(), writerId: getWriterId() };
    await db.collection('lacave').doc('cellar').set(payload);
    lastWriteTime = Date.now();
    setSyncUI('synced', `Synced ${new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}`);
  } catch (e) {
    console.error('Sync write failed:', e);
    setSyncUI(navigator.onLine ? 'error' : 'offline');
  }
}

/**
 * Called after every local change.
 * Saves immediately to localStorage, then debounces the Firestore write by
 * 900 ms so rapid edits (e.g. adjusting quantity) don't spam the database.
 */
function scheduleSave() {
  saveLocal();
  if (!db) return;
  if (syncTimer) clearTimeout(syncTimer);
  setSyncUI('syncing');
  syncTimer = setTimeout(syncToFirestore, 900);
}

// ── Wines read ────────────────────────────────────────────────────────────────

async function loadFromFirestore() {
  if (!db) return null;
  try {
    await fbSignIn();
    const snap = await db.collection('lacave').doc('cellar').get();
    return snap.exists ? snap.data() : null;
  } catch (e) {
    console.warn('Firestore read failed:', e);
    setSyncUI(navigator.onLine ? 'error' : 'offline');
    return null;
  }
}

// ── Wines real-time listener ──────────────────────────────────────────────────

async function startRealtime() {
  if (!db) return;
  if (syncUnsub) syncUnsub();

  const authed = await fbSignIn();
  if (!authed) {
    console.warn('Realtime listener not started: auth failed');
    setSyncUI('error');
    return;
  }

  syncUnsub = db.collection('lacave').doc('cellar').onSnapshot(
    snap => {
      if (!snap.exists) return;
      const data = snap.data();
      // Skip echo: ignore only our own writes (identified by writerId)
      const myId = getWriterId();
      if (data.writerId && data.writerId === myId) return;
      // Skip if data hasn't actually changed
      if (JSON.stringify(data.wines) === JSON.stringify(wines)) return;

      wines = (data.wines || []).map(migrateWine);
      saveLocal();
      render();
      toast(t('sync_remote_update'), 'ok');
      setSyncUI('synced', `Synced ${new Date().toLocaleTimeString([], { hour:'2-digit', minute:'2-digit' })}`);
    },
    err => {
      console.warn('Firestore snapshot error:', err);
      setSyncUI(navigator.onLine ? 'error' : 'offline');
    }
  );
}

// ── Slots write ───────────────────────────────────────────────────────────────

async function syncSlotsToFirestore() {
  if (!db) return;
  try {
    await fbSignIn();
    const payload = { slots, updatedAt: Date.now(), writerId: getWriterId() };
    await db.collection('lacave').doc('slots').set(payload);
    slotsWriteTime = Date.now();
  } catch (e) {
    console.error('Slots sync write failed:', e);
  }
}

/**
 * Called after every local slots change.
 * Saves immediately to localStorage, then debounces the Firestore write.
 */
function scheduleSaveSlots() {
  saveSlots();
  if (!db) return;
  if (slotsTimer) clearTimeout(slotsTimer);
  slotsTimer = setTimeout(syncSlotsToFirestore, 900);
}

// ── Slots read ────────────────────────────────────────────────────────────────

async function loadSlotsFromFirestore() {
  if (!db) return null;
  try {
    await fbSignIn();
    const snap = await db.collection('lacave').doc('slots').get();
    return snap.exists ? snap.data() : null;
  } catch (e) {
    console.warn('Slots Firestore read failed:', e);
    return null;
  }
}

// ── Slots real-time listener ──────────────────────────────────────────────────

async function startSlotsRealtime() {
  if (!db) return;
  if (slotsUnsub) slotsUnsub();

  const authed = await fbSignIn();
  if (!authed) {
    console.warn('Slots realtime listener not started: auth failed');
    return;
  }

  slotsUnsub = db.collection('lacave').doc('slots').onSnapshot(
    snap => {
      if (!snap.exists) return;
      const data = snap.data();
      // Skip echo: ignore only our own writes
      const myId = getWriterId();
      if (data.writerId && data.writerId === myId) return;
      // Skip if data hasn't actually changed
      if (JSON.stringify(data.slots) === JSON.stringify(slots)) return;

      slots = data.slots || [];
      saveSlots();
      render();
    },
    err => {
      console.warn('Slots Firestore snapshot error:', err);
    }
  );
}

// ── Reconnect handler: read-before-write ──────────────────────────────────────

async function _reconcileOnConnect() {
  if (!db) return;
  setSyncUI('syncing');

  // Wines
  try {
    await fbSignIn();
    const remote = await loadFromFirestore();
    const localAt = getLocalSavedAt();
    if (remote && remote.updatedAt > localAt) {
      wines = (remote.wines || []).map(migrateWine);
      saveLocal();
    } else if (localAt > 0) {
      await syncToFirestore();
    }
  } catch (e) {
    console.warn('Reconnect wine sync failed:', e);
  }

  // Slots
  try {
    const remoteSlots = await loadSlotsFromFirestore();
    const localSlotsAt = getSlotsSavedAt();
    if (remoteSlots && remoteSlots.updatedAt > localSlotsAt) {
      slots = remoteSlots.slots || [];
      saveSlots();
    } else if (localSlotsAt > 0) {
      await syncSlotsToFirestore();
    }
  } catch (e) {
    console.warn('Reconnect slot sync failed:', e);
  }

  render();
  setSyncUI('synced');
}

// ── Network events ────────────────────────────────────────────────────────────
window.addEventListener('online',  () => { if (db) _reconcileOnConnect(); });
window.addEventListener('offline', () => setSyncUI('offline'));
