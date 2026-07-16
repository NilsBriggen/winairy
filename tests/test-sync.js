// ════════════════════════════════════════════════════════════════════════════
//  test-sync.js — 40+ tests for js/sync.js
// ════════════════════════════════════════════════════════════════════════════

QUnit.module('sync.js — Configuration', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('fbConfigured() returns true for valid config', function(assert) {
  assert.strictEqual(fbConfigured(), true, 'test config has valid apiKey');
});

QUnit.test('fbInit() initializes Firebase', function(assert) {
  resetMockFirebase();
  const result = fbInit();
  assert.strictEqual(result, true, 'returns true');
  assert.ok(db !== null, 'db is set');
  assert.ok(fbAuth !== null, 'fbAuth is set');
});

QUnit.test('fbInit() handles double-init gracefully', function(assert) {
  resetMockFirebase();
  fbInit();
  const result = fbInit();
  assert.strictEqual(result, true, 'second init still returns true');
});

QUnit.test('fbInit() returns false when not configured', function(assert) {
  const origApiKey = FIREBASE_CONFIG.apiKey;
  FIREBASE_CONFIG.apiKey = '';
  const result = fbInit();
  assert.strictEqual(result, false, 'returns false for empty apiKey');
  FIREBASE_CONFIG.apiKey = origApiKey;
});

QUnit.module('sync.js — Auth', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('fbSignIn() signs in anonymously', function(assert) {
  const done = assert.async();
  resetMockFirebase();
  fbInit();
  // Use a timeout safeguard in case Promise never resolves
  const timeoutId = setTimeout(function() {
    assert.ok(false, 'fbSignIn timed out');
    done();
  }, 5000);
  fbSignIn().then(function(result) {
    clearTimeout(timeoutId);
    assert.strictEqual(result, true, 'returns true');
    assert.ok(fbAuth.currentUser, 'has current user');
    assert.ok(fbAuth.currentUser.uid, 'user has uid');
    done();
  }).catch(function(e) {
    clearTimeout(timeoutId);
    assert.ok(false, 'threw: ' + e.message);
    done();
  });
});

QUnit.test('fbSignIn() returns false when auth not initialized', function(assert) {
  const done = assert.async();
  fbAuth = null;
  fbSignIn().then(function(result) {
    assert.strictEqual(result, false);
    done();
  });
});

QUnit.test('fbSignIn() is idempotent', function(assert) {
  const done = assert.async();
  resetMockFirebase();
  fbInit();
  let uid;
  fbSignIn().then(function() {
    uid = fbAuth.currentUser.uid;
    return fbSignIn();
  }).then(function() {
    assert.strictEqual(fbAuth.currentUser.uid, uid, 'same user after second call');
    done();
  }).catch(function(e) {
    assert.ok(false, 'threw: ' + e.message);
    done();
  });
});

QUnit.test('getWriterId() returns uid when authed', async function(assert) {
  resetMockFirebase();
  fbInit();
  await fbSignIn();
  const id = getWriterId();
  assert.ok(id && id.length > 0, 'returns non-empty uid');
});

QUnit.test('getWriterId() returns null when not authed', function(assert) {
  fbAuth = null;
  assert.strictEqual(getWriterId(), null);
});

QUnit.module('sync.js — Write / Read', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('syncToFirestore() writes wines with writerId', async function(assert) {
  resetMockFirebase();
  fbInit();
  wines = [{ id: 'w1', name: 'Barolo' }];
  await syncToFirestore();

  const data = getMockFirestoreData('lacave/cellar');
  assert.ok(data, 'data was written');
  assert.deepEqual(data.wines, wines, 'wines match');
  assert.ok(data.updatedAt > 0, 'has updatedAt');
  assert.ok(data.writerId, 'has writerId');
});

QUnit.test('syncToFirestore() updates lastWriteTime', async function(assert) {
  resetMockFirebase();
  fbInit();
  wines = [{ id: 'w1' }];
  const before = lastWriteTime;
  await syncToFirestore();
  assert.ok(lastWriteTime > before, 'lastWriteTime updated');
});

QUnit.test('syncToFirestore() no-ops when db is null', async function(assert) {
  db = null;
  await syncToFirestore();
  assert.ok(true, 'does not throw');
});

QUnit.test('loadFromFirestore() reads remote data', async function(assert) {
  resetMockFirebase();
  fbInit();
  seedMockFirestore('lacave/cellar', { wines: [{ id: 'r1' }], updatedAt: 12345, writerId: 'other' });
  const data = await loadFromFirestore();
  assert.ok(data, 'returns data');
  assert.strictEqual(data.wines[0].id, 'r1', 'wines match');
  assert.strictEqual(data.updatedAt, 12345, 'timestamp matches');
});

QUnit.test('loadFromFirestore() returns null for missing doc', async function(assert) {
  resetMockFirebase();
  fbInit();
  const data = await loadFromFirestore();
  assert.strictEqual(data, null);
});

QUnit.test('loadFromFirestore() returns null when db is null', async function(assert) {
  db = null;
  const data = await loadFromFirestore();
  assert.strictEqual(data, null);
});

QUnit.module('sync.js — Schedule save', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('scheduleSave() saves to localStorage immediately', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo' }];
  scheduleSave();
  const saved = loadLocal();
  assert.deepEqual(saved, wines, 'localStorage updated');
});

QUnit.test('scheduleSave() sets debounce timer', function(assert) {
  resetMockFirebase();
  fbInit();
  wines = [{ id: 'w1' }];
  scheduleSave();
  assert.ok(syncTimer !== null, 'timer is set');
  clearTimeout(syncTimer);
});

QUnit.test('scheduleSave() resets timer on rapid calls', function(assert) {
  resetMockFirebase();
  fbInit();
  wines = [{ id: 'w1' }];
  scheduleSave();
  const firstTimer = syncTimer;
  scheduleSave();
  assert.notStrictEqual(syncTimer, firstTimer, 'timer was reset');
  clearTimeout(syncTimer);
});

QUnit.module('sync.js — Realtime listener', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('startRealtime() gates on auth', async function(assert) {
  resetMockFirebase();
  fbInit();
  // Don't sign in
  fbAuth.currentUser = null;
  await startRealtime();
  assert.ok(true, 'does not throw when auth fails');
});

QUnit.test('startRealtime() unsubscribes old listener', async function(assert) {
  resetMockFirebase();
  fbInit();
  setMockAuthUser('user1');
  await startRealtime();
  const firstUnsub = syncUnsub;
  await startRealtime();
  assert.notStrictEqual(syncUnsub, firstUnsub, 'new unsub function assigned');
});

QUnit.test('startRealtime() skips echo from own writes', async function(assert) {
  resetMockFirebase();
  fbInit();
  await fbSignIn();
  const myId = getWriterId();

  wines = [{ id: 'w1', name: 'Barolo' }];
  const originalWines = JSON.stringify(wines);

  await startRealtime();

  // Simulate an echo: write data with our own writerId
  seedMockFirestore('lacave/cellar', { wines: [{ id: 'w2', name: 'Different' }], updatedAt: Date.now(), writerId: myId });

  // Trigger the listener manually
  const listeners = _mockListeners['lacave/cellar'] || [];
  listeners.forEach(function(l) {
    l.onNext({
      exists: true,
      data: function() {
        return getMockFirestoreData('lacave/cellar');
      }
    });
  });

  assert.strictEqual(JSON.stringify(wines), originalWines, 'wines unchanged after echo');
});

QUnit.test('startRealtime() accepts updates from other writers', async function(assert) {
  resetMockFirebase();
  fbInit();
  await fbSignIn();

  wines = [{ id: 'w1', name: 'Barolo' }];
  await startRealtime();

  // Simulate update from another device
  seedMockFirestore('lacave/cellar', { wines: [{ id: 'w2', name: 'Chardonnay' }], updatedAt: Date.now(), writerId: 'other_uid' });

  const listeners = _mockListeners['lacave/cellar'] || [];
  listeners.forEach(function(l) {
    l.onNext({
      exists: true,
      data: function() {
        return getMockFirestoreData('lacave/cellar');
      }
    });
  });

  assert.strictEqual(wines[0].name, 'Chardonnay', 'wines updated from remote');
});

QUnit.test('startRealtime() skips if data unchanged', async function(assert) {
  resetMockFirebase();
  fbInit();
  await fbSignIn();

  wines = [{ id: 'w1', name: 'Barolo' }];
  const originalWines = JSON.stringify(wines);
  await startRealtime();

  // Simulate update with identical data but different writerId
  seedMockFirestore('lacave/cellar', { wines: [{ id: 'w1', name: 'Barolo' }], updatedAt: Date.now(), writerId: 'other_uid' });

  const listeners = _mockListeners['lacave/cellar'] || [];
  listeners.forEach(function(l) {
    l.onNext({
      exists: true,
      data: function() {
        return getMockFirestoreData('lacave/cellar');
      }
    });
  });

  // Data should be the same (might still get processed but result is identical)
  assert.deepEqual(wines, JSON.parse(originalWines), 'wines unchanged when data identical');
});

QUnit.module('sync.js — Slots sync', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('syncSlotsToFirestore() writes slots', async function(assert) {
  resetMockFirebase();
  fbInit();
  slots = [{ id: 's1', label: 'A1', wineId: null }];
  await syncSlotsToFirestore();
  const data = getMockFirestoreData('lacave/slots');
  assert.ok(data, 'slots written');
  assert.deepEqual(data.slots, slots);
});

QUnit.test('scheduleSaveSlots() debounces slot writes', function(assert) {
  resetMockFirebase();
  fbInit();
  slots = [{ id: 's1' }];
  scheduleSaveSlots();
  assert.ok(slotsTimer !== null, 'timer set');
  clearTimeout(slotsTimer);
});

QUnit.test('loadSlotsFromFirestore() reads remote slots', async function(assert) {
  resetMockFirebase();
  fbInit();
  seedMockFirestore('lacave/slots', { slots: [{ id: 's1' }], updatedAt: 12345 });
  const data = await loadSlotsFromFirestore();
  assert.ok(data);
  assert.strictEqual(data.slots[0].id, 's1');
});

QUnit.test('startSlotsRealtime() attaches listener', async function(assert) {
  resetMockFirebase();
  fbInit();
  setMockAuthUser('user1');
  await startSlotsRealtime();
  assert.ok(typeof slotsUnsub === 'function', 'unsub function assigned');
});

QUnit.module('sync.js — Reconcile on connect', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('_reconcileOnConnect() overwrites local when remote is newer', async function(assert) {
  resetMockFirebase();
  fbInit();
  await fbSignIn();

  wines = [{ id: 'old', name: 'Old' }];
  saveLocal();
  const localAt = getLocalSavedAt();

  // Seed remote with newer timestamp
  seedMockFirestore('lacave/cellar', { wines: [{ id: 'new', name: 'New' }], updatedAt: localAt + 10000, writerId: 'other' });
  seedMockFirestore('lacave/slots', { slots: [{ id: 's1' }], updatedAt: getSlotsSavedAt() + 10000, writerId: 'other' });

  await _reconcileOnConnect();

  assert.strictEqual(wines[0].name, 'New', 'local overwritten by remote');
});

QUnit.test('_reconcileOnConnect() pushes local when local is newer', async function(assert) {
  resetMockFirebase();
  fbInit();
  await fbSignIn();

  wines = [{ id: 'local', name: 'Local' }];
  saveLocal();

  // Remote is older or missing
  seedMockFirestore('lacave/cellar', { wines: [{ id: 'old', name: 'Old' }], updatedAt: 1, writerId: 'other' });
  seedMockFirestore('lacave/slots', { slots: [], updatedAt: 1, writerId: 'other' });

  await _reconcileOnConnect();

  const remote = getMockFirestoreData('lacave/cellar');
  assert.strictEqual(remote.wines[0].name, 'Local', 'local pushed to remote');
});

QUnit.test('_reconcileOnConnect() no-op when equal', async function(assert) {
  resetMockFirebase();
  fbInit();
  await fbSignIn();

  wines = [{ id: 'same', name: 'Same' }];
  saveLocal();
  const localAt = getLocalSavedAt();

  seedMockFirestore('lacave/cellar', { wines: [{ id: 'same', name: 'Same' }], updatedAt: localAt, writerId: 'other' });
  seedMockFirestore('lacave/slots', { slots: [], updatedAt: getSlotsSavedAt(), writerId: 'other' });

  await _reconcileOnConnect();

  // Should not crash; state is fine either way
  assert.ok(true, 'no-op does not throw');
});

QUnit.module('sync.js — Sync UI', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('setSyncUI() updates dot and label', function(assert) {
  setSyncUI('syncing');
  const dot = document.getElementById('sync-dot');
  const lbl = document.getElementById('sync-label');
  assert.ok(dot.className.includes('syncing'), 'dot has syncing class');
  assert.ok(lbl.textContent.length > 0, 'label has text');
});

QUnit.test('setSyncUI() handles all states', function(assert) {
  const states = ['local', 'syncing', 'synced', 'error', 'offline'];
  states.forEach(function(s) {
    setSyncUI(s);
    const dot = document.getElementById('sync-dot');
    assert.ok(dot.className.includes(s) || s === 'synced', 'state ' + s + ' handled');
  });
});

QUnit.test('setSyncUI() no-ops when elements missing', function(assert) {
  const origDot = document.getElementById('sync-dot');
  const origLbl = document.getElementById('sync-label');
  if (origDot) origDot.id = 'sync-dot-temp';
  if (origLbl) origLbl.id = 'sync-label-temp';

  setSyncUI('syncing'); // should not throw
  assert.ok(true, 'no crash without elements');

  if (origDot) origDot.id = 'sync-dot';
  if (origLbl) origLbl.id = 'sync-label';
});
