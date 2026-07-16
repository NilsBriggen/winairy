// ════════════════════════════════════════════════════════════════════════════
//  test-app-state.js — 40+ tests for app.js state, navigation, routing
// ════════════════════════════════════════════════════════════════════════════

QUnit.module('app-state — URL Routing', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('parsePath() parses all known routes', function(assert) {
  assert.deepEqual(parsePath('/'), { view: 'dashboard' }, 'root');
  assert.deepEqual(parsePath('/index.html'), { view: 'dashboard' }, 'index.html');
  assert.deepEqual(parsePath('/cellar'), { view: 'cellar', cellarTab: 'cellar' });
  assert.deepEqual(parsePath('/wishlist'), { view: 'cellar', cellarTab: 'wishlist' });
  assert.deepEqual(parsePath('/stats'), { view: 'stats' });
  assert.deepEqual(parsePath('/rack'), { view: 'rack' });
  assert.deepEqual(parsePath('/settings'), { view: 'settings' });
  assert.deepEqual(parsePath('/wine/new'), { view: 'form', add: true });
  assert.deepEqual(parsePath('/wine/abc123'), { view: 'detail', id: 'abc123' });
  assert.deepEqual(parsePath('/wine/abc123/edit'), { view: 'form', editId: 'abc123' });
  assert.deepEqual(parsePath('/slot/s1'), { view: 'slotlookup', slotId: 's1' });
});

QUnit.test('parsePath() falls back to dashboard for unknown routes', function(assert) {
  assert.deepEqual(parsePath('/unknown'), { view: 'dashboard' });
  assert.deepEqual(parsePath('/wine'), { view: 'dashboard' });
});

QUnit.test('getPathFromState() returns correct paths', function(assert) {
  view = 'dashboard'; assert.strictEqual(getPathFromState(), '/');
  view = 'cellar'; cellarTab = 'cellar'; assert.strictEqual(getPathFromState(), '/cellar');
  view = 'cellar'; cellarTab = 'wishlist'; assert.strictEqual(getPathFromState(), '/wishlist');
  view = 'stats'; assert.strictEqual(getPathFromState(), '/stats');
  view = 'rack'; assert.strictEqual(getPathFromState(), '/rack');
  view = 'settings'; assert.strictEqual(getPathFromState(), '/settings');
  view = 'detail'; selectedId = 'w1'; assert.strictEqual(getPathFromState(), '/wine/w1');
  view = 'form'; editId = 'w1'; assert.strictEqual(getPathFromState(), '/wine/w1/edit');
  view = 'form'; editId = null; assert.strictEqual(getPathFromState(), '/wine/new');
  view = 'slotlookup'; selectedSlot = 's1'; assert.strictEqual(getPathFromState(), '/slot/s1');
});

QUnit.test('applyRoute() sets state for detail view', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', tags: [], wishlist: false }];
  applyRoute({ view: 'detail', id: 'w1' });
  assert.strictEqual(view, 'detail');
  assert.strictEqual(selectedId, 'w1');
  assert.strictEqual(detailTab, 'info');
});

QUnit.test('applyRoute() sets state for form edit', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', tags: [], wishlist: false, schemaVersion: 2 }];
  applyRoute({ view: 'form', editId: 'w1' });
  assert.strictEqual(view, 'form');
  assert.strictEqual(editId, 'w1');
  assert.strictEqual(appForm.name, 'Barolo');
});

QUnit.test('applyRoute() sets state for add form', function(assert) {
  cellarTab = 'cellar';
  applyRoute({ view: 'form', add: true });
  assert.strictEqual(view, 'form');
  assert.strictEqual(editId, null);
  assert.strictEqual(appForm.wishlist, false);
});

QUnit.test('applyRoute() sets state for slot lookup', function(assert) {
  applyRoute({ view: 'slotlookup', slotId: 's1' });
  assert.strictEqual(view, 'slotlookup');
  assert.strictEqual(selectedSlot, 's1');
});

QUnit.test('applyRoute() falls back to cellar for missing wine', function(assert) {
  wines = [];
  applyRoute({ view: 'detail', id: 'missing' });
  assert.strictEqual(view, 'cellar');
});

QUnit.module('app-state — Navigation', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('go() switches view and resets ids', function(assert) {
  selectedId = 'w1'; editId = 'w1'; selectedSlot = 's1';
  go('stats');
  assert.strictEqual(view, 'stats');
  assert.strictEqual(selectedId, null, 'clears selectedId');
  assert.strictEqual(editId, null, 'clears editId');
  assert.strictEqual(selectedSlot, null, 'clears selectedSlot');
});

QUnit.test('go() preserves selectedId for detail view', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', quantity: 1, wishlist: false, tags: [], consumed: [], schemaVersion: 2 }];
  selectedId = 'w1';
  go('detail');
  assert.strictEqual(selectedId, 'w1');
});

QUnit.test('goSlot() sets slot lookup state', function(assert) {
  goSlot('s1');
  assert.strictEqual(view, 'slotlookup');
  assert.strictEqual(selectedSlot, 's1');
});

QUnit.test('openDetail() sets detail state', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', quantity: 1, wishlist: false, tags: [], consumed: [], schemaVersion: 2 }];
  openDetail('w1');
  assert.strictEqual(view, 'detail');
  assert.strictEqual(selectedId, 'w1');
  assert.strictEqual(detailTab, 'info');
});

QUnit.test('startAdd() initializes form', function(assert) {
  cellarTab = 'cellar';
  startAdd(false);
  assert.strictEqual(view, 'form');
  assert.strictEqual(editId, null);
  assert.strictEqual(quickAdd, false);
  assert.strictEqual(appForm.wishlist, false);
});

QUnit.test('startAdd(true) sets quickAdd', function(assert) {
  startAdd(true);
  assert.strictEqual(quickAdd, true);
});

QUnit.test('startAdd() respects cellarTab for wishlist', function(assert) {
  cellarTab = 'wishlist';
  startAdd(false);
  assert.strictEqual(appForm.wishlist, true);
});

QUnit.test('startEdit() populates form from wine', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', producer: 'Giacomo', vintage: 2016, price: 85, drink_from: 2023, drink_until: 2035, rating: 5, wishlist: false, tags: ['organic'], section: 'Reds', location: 'Rack A', photo: null, consumed: [], purchaseDate: '', store: '', schemaVersion: 2 }];
  startEdit('w1');
  assert.strictEqual(view, 'form');
  assert.strictEqual(editId, 'w1');
  assert.strictEqual(appForm.name, 'Barolo');
  assert.strictEqual(appForm.rating, 5);
  assert.deepEqual(appForm.tags, ['organic']);
});

QUnit.test('cancelForm() returns to cellar for new wine', function(assert) {
  view = 'form'; editId = null;
  cancelForm();
  assert.strictEqual(view, 'cellar');
});

QUnit.test('cancelForm() returns to detail for edit', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', quantity: 1, wishlist: false, tags: [], consumed: [], schemaVersion: 2 }];
  view = 'form'; editId = 'w1';
  cancelForm();
  assert.strictEqual(view, 'detail');
  assert.strictEqual(selectedId, 'w1');
});

QUnit.module('app-state — Theme', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('getEffectiveTheme() returns dark/light/system', function(assert) {
  appTheme = 'dark';
  assert.strictEqual(getEffectiveTheme(), 'dark');
  appTheme = 'light';
  assert.strictEqual(getEffectiveTheme(), 'light');
});

QUnit.test('getEffectiveTheme() resolves system theme', function(assert) {
  appTheme = 'system';
  const expected = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  assert.strictEqual(getEffectiveTheme(), expected);
});

QUnit.test('setTheme() persists and applies theme', function(assert) {
  setTheme('light');
  assert.strictEqual(appTheme, 'light');
  assert.strictEqual(localStorage.getItem('cave_theme'), 'light');
  assert.strictEqual(document.documentElement.getAttribute('data-theme'), 'light');
});

QUnit.test('cycleTheme() cycles through dark/light/system', function(assert) {
  appTheme = 'dark';
  cycleTheme();
  assert.strictEqual(appTheme, 'light');
  cycleTheme();
  assert.strictEqual(appTheme, 'system');
  cycleTheme();
  assert.strictEqual(appTheme, 'dark');
});

QUnit.module('app-state — Filters', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('countActiveFilters() counts all filter types', function(assert) {
  filterColor = 'red';
  activeFilters = { status: ['ready'], vintageMin: 2010, vintageMax: 2020, minRating: 4, countries: ['Italy'], tags: ['organic'], section: 'Reds' };
  assert.strictEqual(countActiveFilters(), 7, 'all 7 filter types counted');
});

QUnit.test('countActiveFilters() returns 0 when clean', function(assert) {
  filterColor = 'all';
  activeFilters = {};
  assert.strictEqual(countActiveFilters(), 0);
});

QUnit.test('clearActiveFilters() resets filters', function(assert) {
  filterColor = 'red';
  activeFilters = { status: ['ready'] };
  showFilterPanel = true;
  clearActiveFilters();
  assert.deepEqual(activeFilters, {});
  assert.strictEqual(showFilterPanel, false);
});

QUnit.test('toggleFilterStatus() adds and removes status', function(assert) {
  activeFilters = {};
  toggleFilterStatus('ready');
  assert.deepEqual(activeFilters.status, ['ready']);
  toggleFilterStatus('ready');
  assert.deepEqual(activeFilters.status, []);
});

QUnit.test('toggleFilterCountry() adds and removes country', function(assert) {
  activeFilters = {};
  toggleFilterCountry('Italy');
  assert.deepEqual(activeFilters.countries, ['Italy']);
  toggleFilterCountry('France');
  assert.deepEqual(activeFilters.countries, ['Italy', 'France']);
});

QUnit.test('toggleFilterTag() adds and removes tag', function(assert) {
  activeFilters = {};
  toggleFilterTag('organic');
  assert.deepEqual(activeFilters.tags, ['organic']);
  toggleFilterTag('organic');
  assert.deepEqual(activeFilters.tags, []);
});

QUnit.test('setFilterSection() sets and toggles section', function(assert) {
  setFilterSection('Reds');
  assert.strictEqual(activeFilters.section, 'Reds');
  setFilterSection('Reds');
  assert.strictEqual(activeFilters.section, '', 'toggles off');
});

QUnit.test('setFilterRating() sets and toggles rating', function(assert) {
  setFilterRating(4);
  assert.strictEqual(activeFilters.minRating, 4);
  setFilterRating(4);
  assert.strictEqual(activeFilters.minRating, 0, 'toggles off');
});

QUnit.test('setVintageRange() sets min and max', function(assert) {
  setVintageRange('2010', '2020');
  assert.strictEqual(activeFilters.vintageMin, 2010);
  assert.strictEqual(activeFilters.vintageMax, 2020);
});

QUnit.module('app-state — Batch select', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('toggleSelectMode() toggles select mode', function(assert) {
  selectMode = false;
  toggleSelectMode();
  assert.strictEqual(selectMode, true);
  assert.strictEqual(selectedIds.size, 0, 'clears selectedIds');
});

QUnit.test('toggleSelectId() adds and removes ids', function(assert) {
  toggleSelectId('w1');
  assert.ok(selectedIds.has('w1'));
  toggleSelectId('w1');
  assert.ok(!selectedIds.has('w1'));
});

QUnit.test('selectAll() selects all filtered wines', function(assert) {
  wines = [
    { id: 'w1', name: 'A', wishlist: false, color: 'red', tags: [], dateAdded: '2024-01-01' },
    { id: 'w2', name: 'B', wishlist: false, color: 'white', tags: [], dateAdded: '2024-01-02' },
  ];
  cellarTab = 'cellar';
  search = ''; filterColor = 'all'; activeFilters = {};
  selectAll();
  assert.strictEqual(selectedIds.size, 2, 'selects all');
});

QUnit.test('deleteSelected() removes selected wines', function(assert) {
  wines = [
    { id: 'w1', name: 'A', wishlist: false },
    { id: 'w2', name: 'B', wishlist: false },
  ];
  selectedIds = new Set(['w1']);
  selectMode = true;
  // Mock confirm to always return true
  const origConfirm = window.confirm;
  window.confirm = function() { return true; };
  deleteSelected();
  window.confirm = origConfirm;
  assert.strictEqual(wines.length, 1, 'one wine removed');
  assert.strictEqual(wines[0].id, 'w2');
  assert.strictEqual(selectMode, false, 'exits select mode');
});

QUnit.test('moveSelectedToWishlist() moves wines to wishlist', function(assert) {
  wines = [
    { id: 'w1', name: 'A', wishlist: false },
    { id: 'w2', name: 'B', wishlist: false },
  ];
  selectedIds = new Set(['w1']);
  selectMode = true;
  moveSelectedToWishlist();
  assert.strictEqual(wines[0].wishlist, true, 'w1 is wishlist');
  assert.strictEqual(wines[1].wishlist, false, 'w2 is still cellar');
  assert.strictEqual(selectMode, false, 'exits select mode');
});

QUnit.module('app-state — Detail tabs', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('setDetailTab() changes tab', function(assert) {
  detailTab = 'info';
  setDetailTab('history');
  assert.strictEqual(detailTab, 'history');
});
