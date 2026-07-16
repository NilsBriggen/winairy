// ════════════════════════════════════════════════════════════════════════════
//  wine-db.js — Local wine database (IndexedDB) with prefix search
//  Loaded on app init; searches LWIN + X-Wines data locally.
// ════════════════════════════════════════════════════════════════════════════

const WINE_DB_NAME = 'LaCaveWineDB';
const WINE_DB_VERSION = 1;

let _wineMap = {};      // id → wine record
let _prefixIndex = {};  // prefix → [ids]
let _wineDbReady = false;
let _wineDbLoading = false;

/** Open (or create) the IndexedDB for wines. */
function openWineDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(WINE_DB_NAME, WINE_DB_VERSION);
    req.onerror = () => reject(req.error);
    req.onsuccess = () => resolve(req.result);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;
      if (!db.objectStoreNames.contains('wines')) {
        db.createObjectStore('wines', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta', { keyPath: 'key' });
      }
    };
  });
}

/** Bulk-put wines into IndexedDB. */
async function _bulkPutWines(wines) {
  const db = await openWineDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('wines', 'readwrite');
    const store = tx.objectStore('wines');
    wines.forEach(w => store.put(w));
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Count wines in IndexedDB. */
async function _countWines() {
  const db = await openWineDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('wines', 'readonly');
    const store = tx.objectStore('wines');
    const req = store.count();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

/** Check if meta key exists. */
async function _getMeta(key) {
  const db = await openWineDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('meta', 'readonly');
    const store = tx.objectStore('meta');
    const req = store.get(key);
    req.onsuccess = () => resolve(req.result ? req.result.value : null);
    req.onerror = () => reject(req.error);
  });
}

/** Set meta key. */
async function _setMeta(key, value) {
  const db = await openWineDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction('meta', 'readwrite');
    const store = tx.objectStore('meta');
    store.put({ key, value });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

/** Decompress gzip bytes using native DecompressionStream. */
async function _decompressGzip(arrayBuffer) {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Browser does not support gzip decompression');
  }
  const stream = new Response(arrayBuffer).body;
  const decompressed = stream.pipeThrough(new DecompressionStream('gzip'));
  return await new Response(decompressed).arrayBuffer();
}

/** Load the wine database on first boot. */
async function initWineDatabase() {
  if (_wineDbReady) return;
  _wineDbLoading = true;

  let slowLoadTimer = null;
  try {
    const count = await _countWines();
    if (count === 0) {
      // First boot: fetch the bundled database
      slowLoadTimer = setTimeout(() => {
        _showDbLoadingIndicator(true);
      }, 3000);

      const res = await fetch(WINE_DB_URL);
      if (!res.ok) throw new Error('Failed to load wine database from ' + WINE_DB_URL);

      const compressed = await res.arrayBuffer();
      const decompressed = await _decompressGzip(compressed);
      const text = new TextDecoder().decode(decompressed);
      const data = JSON.parse(text);

      clearTimeout(slowLoadTimer);
      _showDbLoadingIndicator(false);

      if (data.wines && data.wines.length) {
        await _bulkPutWines(data.wines);
        _wineMap = {};
        data.wines.forEach(w => { _wineMap[w.id] = w; });
        _prefixIndex = data.prefixIndex || {};
        await _setMeta('hasDb', true);
      }
    } else {
      // Subsequent boot: load from IndexedDB
      const db = await openWineDB();
      const tx = db.transaction('wines', 'readonly');
      const store = tx.objectStore('wines');
      const req = store.getAll();
      await new Promise((resolve, reject) => {
        req.onsuccess = () => {
          req.result.forEach(w => { _wineMap[w.id] = w; });
          resolve();
        };
        req.onerror = () => reject(req.error);
      });

      // Load prefix index from bundled file
      const res = await fetch(WINE_DB_URL);
      if (res.ok) {
        const compressed = await res.arrayBuffer();
        const decompressed = await _decompressGzip(compressed);
        const text = new TextDecoder().decode(decompressed);
        const data = JSON.parse(text);
        _prefixIndex = data.prefixIndex || {};
      }
    }
    _wineDbReady = true;
  } catch (e) {
    console.warn('Wine DB init failed:', e);
    _wineDbReady = false;
  } finally {
    _wineDbLoading = false;
    if (slowLoadTimer) clearTimeout(slowLoadTimer);
    _showDbLoadingIndicator(false);
  }
}

/** Show or hide the first-boot loading indicator. */
function _showDbLoadingIndicator(show) {
  let el = document.getElementById('db-loading-indicator');
  if (!show) {
    if (el) el.style.display = 'none';
    return;
  }
  if (!el) {
    el = document.createElement('div');
    el.id = 'db-loading-indicator';
    el.className = 'db-loading';
    el.innerHTML = `
      <div class="db-loading-spinner"></div>
      <div class="db-loading-text">${t('db_loading')}</div>
      <div class="db-loading-sub">${t('db_loading_sub')}</div>
    `;
    document.body.appendChild(el);
  }
  el.style.display = '';
}

/** Search wines by query string. Returns up to `limit` scored matches. */
function searchWines(query, limit = 10) {
  if (!_wineDbReady || !query) return [];

  const terms = query.toLowerCase().split(/\s+/).filter(t => t.length >= 2);
  if (!terms.length) return [];

  const candidateSets = terms.map(term => {
    const prefix3 = term.slice(0, 3);
    const ids = _prefixIndex[prefix3] || [];
    return new Set(ids);
  });

  let intersection = new Set();
  if (candidateSets.length) {
    intersection = candidateSets[0];
    for (let i = 1; i < candidateSets.length; i++) {
      intersection = new Set([...intersection].filter(x => candidateSets[i].has(x)));
    }
  }

  const results = [];
  Array.from(intersection).forEach(id => {
    const wine = _wineMap[id];
    if (!wine) return;
    const haystack = (wine.name + ' ' + wine.producer + ' ' + wine.region + ' ' + wine.country).toLowerCase();
    let score = 0;
    terms.forEach(term => {
      if (wine.name.toLowerCase().startsWith(term)) score += 5;
      else if (wine.producer.toLowerCase().startsWith(term)) score += 4;
      else if (haystack.startsWith(term)) score += 3;
      else if (haystack.includes(' ' + term)) score += 2;
      else if (haystack.includes(term)) score += 1;
    });
    if (score > 0) results.push({ wine, score });
  });

  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

/** Get a single wine by ID. */
function getWineById(id) {
  return _wineMap[id] || null;
}

/** Try to find a DB match for an existing user wine. Returns DB wine ID or null. */
function tryAutoMatchWine(userWine) {
  if (!userWine || userWine.dbMatchId || !_wineDbReady) return null;
  const query = (userWine.name || '').trim();
  if (!query || query.length < 3) return null;

  const results = searchWines(query, 5);
  if (!results.length) return null;

  const top = results[0].wine;
  const userName = query.toLowerCase();
  const dbName = (top.name || '').toLowerCase();
  const dbProducer = (top.producer || '').toLowerCase();

  const nameMatch = userName.includes(dbName) || dbName.includes(userName);
  const producerMatch = userWine.producer &&
    (dbProducer.includes(userWine.producer.toLowerCase()) ||
     userWine.producer.toLowerCase().includes(dbProducer));

  if (nameMatch || producerMatch) {
    return top.id;
  }
  return null;
}

/** Check if the database is ready. */
function isWineDbReady() {
  return _wineDbReady;
}
