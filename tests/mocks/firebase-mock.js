// ════════════════════════════════════════════════════════════════════════════
//  Stateful in-memory Firebase mock with multi-device simulation support
// ════════════════════════════════════════════════════════════════════════════

const _mockFirestoreData = {};
const _mockListeners = {};
let _mockAuthInstance = null;
let _mockDbInstance = null;

function _notifyDocListeners(path, data) {
  const listeners = _mockListeners[path] || [];
  listeners.forEach(l => {
    try {
      l.onNext({
        exists: true,
        data: function() { return JSON.parse(JSON.stringify(data)); }
      });
    } catch (e) {}
  });
}

function _clearMockFirestore() {
  for (const key in _mockFirestoreData) delete _mockFirestoreData[key];
  for (const key in _mockListeners) delete _mockListeners[key];
}

class MockAuth {
  constructor() {
    this.currentUser = null;
  }
  signInAnonymously() {
    if (!this.currentUser) {
      this.currentUser = {
        uid: 'test_uid_' + Math.random().toString(36).slice(2, 8),
        isAnonymous: true
      };
    }
    return Promise.resolve({ user: this.currentUser });
  }
  signOut() {
    this.currentUser = null;
    return Promise.resolve();
  }
}

class MockFirestoreDocRef {
  constructor(collection, id) {
    this._collection = collection;
    this._id = id;
    this._path = collection + '/' + id;
  }
  set(data) {
    _mockFirestoreData[this._path] = JSON.parse(JSON.stringify(data));
    _notifyDocListeners(this._path, _mockFirestoreData[this._path]);
    return Promise.resolve();
  }
  get() {
    const data = _mockFirestoreData[this._path];
    return Promise.resolve({
      exists: !!data,
      data: function() { return data ? JSON.parse(JSON.stringify(data)) : null; }
    });
  }
  onSnapshot(onNext, onError) {
    if (!_mockListeners[this._path]) _mockListeners[this._path] = [];
    const listener = { onNext, onError };
    _mockListeners[this._path].push(listener);
    // Immediate callback with current data
    const data = _mockFirestoreData[this._path];
    if (data) {
      try {
        onNext({
          exists: true,
          data: function() { return JSON.parse(JSON.stringify(data)); }
        });
      } catch (e) {}
    }
    return function() {
      const arr = _mockListeners[this._path];
      if (arr) {
        const idx = arr.indexOf(listener);
        if (idx >= 0) arr.splice(idx, 1);
      }
    }.bind(this);
  }
}

class MockFirestoreCollectionRef {
  constructor(name) {
    this._name = name;
  }
  doc(id) {
    return new MockFirestoreDocRef(this._name, id);
  }
}

class MockFirestore {
  enablePersistence(opts) {
    return Promise.resolve();
  }
  collection(name) {
    return new MockFirestoreCollectionRef(name);
  }
}

const firebase = {
  apps: [],
  initializeApp: function(config) {
    this.apps.push({ name: '[DEFAULT]', options: config });
    return this.apps[0];
  },
  firestore: function() {
    if (!_mockDbInstance) _mockDbInstance = new MockFirestore();
    return _mockDbInstance;
  },
  auth: function() {
    if (!_mockAuthInstance) _mockAuthInstance = new MockAuth();
    return _mockAuthInstance;
  },
};

// Helpers for tests
function resetMockFirebase() {
  _clearMockFirestore();
  if (_mockAuthInstance) _mockAuthInstance.currentUser = null;
  _mockAuthInstance = null;
  _mockDbInstance = null;
  firebase.apps.length = 0;
  db = null;
  fbAuth = null;
  if (typeof syncTimer === 'number') clearTimeout(syncTimer);
  syncUnsub = null;
  syncTimer = null;
  lastWriteTime = 0;
  if (typeof slotsTimer === 'number') clearTimeout(slotsTimer);
  slotsUnsub = null;
  slotsTimer = null;
  slotsWriteTime = 0;
}

function seedMockFirestore(path, data) {
  _mockFirestoreData[path] = JSON.parse(JSON.stringify(data));
}

function getMockFirestoreData(path) {
  return _mockFirestoreData[path] ? JSON.parse(JSON.stringify(_mockFirestoreData[path])) : null;
}

function setMockAuthUser(uid) {
  if (!_mockAuthInstance) _mockAuthInstance = new MockAuth();
  _mockAuthInstance.currentUser = { uid: uid || 'test_uid_default', isAnonymous: true };
}
