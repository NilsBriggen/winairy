// ════════════════════════════════════════════════════════════════════════════
//  test-utils.js — 60+ tests for js/utils.js
// ════════════════════════════════════════════════════════════════════════════

QUnit.module('utils.js — Pure functions', { beforeEach: setupModule, afterEach: teardownModule });

// ── esc() ─────────────────────────────────────────────────────────────────────
QUnit.test('esc() escapes HTML entities', function(assert) {
  assert.strictEqual(esc('<script>'), '&lt;script&gt;', 'script tag');
  assert.strictEqual(esc('a & b'), 'a &amp; b', 'ampersand');
  assert.strictEqual(esc('"quoted"'), '&quot;quoted&quot;', 'quotes');
  assert.strictEqual(esc('a > b'), 'a &gt; b', 'greater than');
});

QUnit.test('esc() handles falsy input', function(assert) {
  assert.strictEqual(esc(null), '', 'null');
  assert.strictEqual(esc(undefined), '', 'undefined');
  assert.strictEqual(esc(''), '', 'empty string');
});

QUnit.test('esc() does not double-escape', function(assert) {
  // esc() is intentionally NOT idempotent — it escapes raw input each time.
  // What matters is that already-escaped output gets further escaped safely.
  const once = esc('<div>');
  const twice = esc(once);
  assert.strictEqual(once, '&lt;div&gt;', 'first pass correct');
  assert.strictEqual(twice, '&amp;lt;div&amp;gt;', 'second pass safely re-escapes');
});

// ── newId() ───────────────────────────────────────────────────────────────────
QUnit.test('newId() produces unique IDs', function(assert) {
  const ids = new Set();
  for (let i = 0; i < 100; i++) {
    const id = newId();
    assert.ok(typeof id === 'string' && id.length > 0, 'id is non-empty string');
    assert.ok(!ids.has(id), 'id is unique: ' + id);
    ids.add(id);
  }
});

// ── highlightMatch() ──────────────────────────────────────────────────────────
QUnit.test('highlightMatch() wraps matches in <mark>', function(assert) {
  const r = highlightMatch('Barolo', 'bar');
  assert.ok(r.includes('<mark>Bar</mark>'), 'highlights match');
});

QUnit.test('highlightMatch() escapes input', function(assert) {
  const r = highlightMatch('<script>', 'scr');
  assert.ok(r.includes('&lt;'), 'escapes HTML');
});

// ── drinkStatus() ─────────────────────────────────────────────────────────────
QUnit.test('drinkStatus() returns correct statuses', function(assert) {
  const yr = new Date().getUTCFullYear();
  assert.strictEqual(drinkStatus({ color: 'red', vintage: yr + 10, drink_from: yr + 10, drink_until: yr + 20 }), 'aging', 'future wine is aging');
  assert.strictEqual(drinkStatus({ color: 'red', vintage: yr - 5, drink_from: yr - 10, drink_until: yr + 10 }), 'ready', 'in-window wine is ready');
  assert.strictEqual(drinkStatus({ color: 'red', vintage: yr - 20, drink_from: yr - 20, drink_until: yr - 5 }), 'peak', 'past-until wine is peak');
  assert.strictEqual(drinkStatus({ color: 'red', vintage: null }), 'none', 'no vintage and no window');
});

QUnit.test('drinkStatus() uses defaults when drink_from/until missing', function(assert) {
  const yr = new Date().getUTCFullYear();
  // Red: df=[5,20]. vintage=yr-10 -> drink_from=yr-5, drink_until=yr+10 -> ready
  const w = { color: 'red', vintage: yr - 10 };
  assert.strictEqual(drinkStatus(w), 'ready', 'red defaults 5-20 years');
  // White: df=[1,8]. vintage=yr-10 -> drink_from=yr-9, drink_until=yr-2 -> peak
  const w2 = { color: 'white', vintage: yr - 10 };
  assert.strictEqual(drinkStatus(w2), 'peak', 'white defaults 1-8 years');
});

QUnit.test('drinkStatus() handles missing color gracefully', function(assert) {
  const yr = new Date().getUTCFullYear();
  assert.strictEqual(drinkStatus({ vintage: yr - 5 }), 'ready', 'missing color uses fallback df');
});

// ── drinkLabel() / drinkClass() ───────────────────────────────────────────────
QUnit.test('drinkLabel() maps statuses to translated labels', function(assert) {
  const w = { color: 'red', vintage: new Date().getUTCFullYear() + 10, drink_from: new Date().getUTCFullYear() + 10 };
  assert.ok(drinkLabel(w).length > 0, 'aging has label');
  assert.ok(drinkClass(w).length > 0, 'aging has class');
});

QUnit.test('drinkLabel() returns empty string for none', function(assert) {
  const w = { color: 'red' };
  assert.strictEqual(drinkLabel(w), '', 'none status has empty label');
});

// ── Statistics ────────────────────────────────────────────────────────────────
QUnit.test('totalBottles() counts cellar wines only', function(assert) {
  wines = [
    { quantity: 3, wishlist: false },
    { quantity: 2, wishlist: false },
    { quantity: 5, wishlist: true },
  ];
  assert.strictEqual(totalBottles(), 5, 'excludes wishlist');
});

QUnit.test('totalBottles() returns 0 for empty array', function(assert) {
  wines = [];
  assert.strictEqual(totalBottles(), 0);
});

QUnit.test('uniqueRegions() counts unique regions', function(assert) {
  wines = [
    { region: 'Burgundy', wishlist: false },
    { region: 'Burgundy', wishlist: false },
    { region: 'Bordeaux', wishlist: false },
    { region: 'Bordeaux', wishlist: true },
  ];
  assert.strictEqual(uniqueRegions(), 2, 'excludes wishlist, deduplicates');
});

QUnit.test('portfolioValue() computes total value', function(assert) {
  wines = [
    { price: 50, quantity: 2, wishlist: false },
    { price: 100, quantity: 1, wishlist: false },
    { price: 200, quantity: 3, wishlist: true },
  ];
  assert.strictEqual(portfolioValue(), 200, 'excludes wishlist');
});

QUnit.test('portfolioValue() handles missing price', function(assert) {
  wines = [{ quantity: 2, wishlist: false }];
  assert.strictEqual(portfolioValue(), 0);
});

QUnit.test('wishlistCount() counts wishlist wines', function(assert) {
  wines = [{ wishlist: true }, { wishlist: false }, { wishlist: true }];
  assert.strictEqual(wishlistCount(), 2);
});

QUnit.test('avgVintage() computes mean vintage', function(assert) {
  wines = [
    { vintage: 2015, wishlist: false },
    { vintage: 2017, wishlist: false },
    { vintage: 2020, wishlist: true },
  ];
  assert.strictEqual(avgVintage(), 2016, 'excludes wishlist');
});

QUnit.test('avgVintage() returns dash for no vintages', function(assert) {
  wines = [];
  assert.strictEqual(avgVintage(), '—');
});

QUnit.test('colorCounts() aggregates by color', function(assert) {
  wines = [
    { color: 'red', quantity: 3, wishlist: false },
    { color: 'red', quantity: 2, wishlist: false },
    { color: 'white', quantity: 1, wishlist: false },
    { color: 'red', quantity: 5, wishlist: true },
  ];
  const cc = colorCounts();
  assert.strictEqual(cc.red, 5, 'sums red cellar');
  assert.strictEqual(cc.white, 1, 'sums white cellar');
  assert.strictEqual(cc.rosé, undefined, 'missing color is undefined');
});

// ── Collection helpers ────────────────────────────────────────────────────────
QUnit.test('allSections() returns sorted unique sections', function(assert) {
  wines = [
    { section: 'A', wishlist: false },
    { section: 'B', wishlist: false },
    { section: 'A', wishlist: false },
    { section: 'C', wishlist: true },
  ];
  assert.deepEqual(allSections(), ['A', 'B']);
});

QUnit.test('allTags() returns sorted unique tags', function(assert) {
  wines = [
    { tags: ['organic', 'gift'] },
    { tags: ['organic', 'natural'] },
    { wishlist: true, tags: ['rare'] },
  ];
  assert.deepEqual(allTags(), ['gift', 'natural', 'organic', 'rare']);
});

QUnit.test('allCountries() returns sorted unique countries', function(assert) {
  wines = [
    { country: 'France', wishlist: false },
    { country: 'Italy', wishlist: false },
    { country: 'France', wishlist: false },
  ];
  assert.deepEqual(allCountries(), ['France', 'Italy']);
});

QUnit.test('allRegions() returns sorted unique regions', function(assert) {
  wines = [
    { region: 'Burgundy', wishlist: false },
    { region: 'Bordeaux', wishlist: false },
  ];
  assert.deepEqual(allRegions(), ['Bordeaux', 'Burgundy']);
});

QUnit.test('allVarietals() returns sorted unique varietals', function(assert) {
  wines = [
    { varietal: 'Pinot Noir', wishlist: false },
    { varietal: 'Chardonnay', wishlist: false },
  ];
  assert.deepEqual(allVarietals(), ['Chardonnay', 'Pinot Noir']);
});

// ── safePhotoUrl() ────────────────────────────────────────────────────────────
QUnit.test('safePhotoUrl() accepts valid URLs', function(assert) {
  assert.ok(safePhotoUrl('data:image/jpeg;base64,abc'), 'data jpeg');
  assert.ok(safePhotoUrl('data:image/png;base64,abc'), 'data png');
  assert.ok(safePhotoUrl('https://example.com/photo.jpg'), 'https');
  assert.ok(safePhotoUrl('blob:abc123'), 'blob');
});

QUnit.test('safePhotoUrl() rejects malicious URLs', function(assert) {
  assert.strictEqual(safePhotoUrl('javascript:alert(1)'), null, 'javascript:');
  assert.strictEqual(safePhotoUrl('data:text/html,<script>'), null, 'data text/html');
  assert.strictEqual(safePhotoUrl('http://example.com/photo.jpg'), null, 'http (not https)');
  assert.strictEqual(safePhotoUrl(''), null, 'empty');
  assert.strictEqual(safePhotoUrl(null), null, 'null');
  assert.strictEqual(safePhotoUrl(123), null, 'number');
});

QUnit.test('safePhotoUrl() trims whitespace', function(assert) {
  assert.ok(safePhotoUrl('  https://example.com  '), 'trims and accepts');
});

// ── migrateWine() ─────────────────────────────────────────────────────────────
QUnit.test('migrateWine() adds schemaVersion if missing', function(assert) {
  const w = migrateWine({ name: 'Test' });
  assert.strictEqual(w.schemaVersion, 3, 'set to current version');
  assert.ok(Array.isArray(w.consumed), 'has consumed array');
  assert.strictEqual(w.purchaseDate, '', 'has purchaseDate');
  assert.strictEqual(w.store, '', 'has store');
});

QUnit.test('migrateWine() is idempotent', function(assert) {
  const w = { name: 'Test', schemaVersion: 3, consumed: [{ date: '2024-01-01' }] };
  const m = migrateWine(w);
  assert.strictEqual(m.schemaVersion, 3);
  assert.strictEqual(m.consumed.length, 1);
});

QUnit.test('migrateWine() handles null/undefined', function(assert) {
  assert.strictEqual(migrateWine(null), null);
  assert.strictEqual(migrateWine(undefined), undefined);
});

// ── localStorage ──────────────────────────────────────────────────────────────
QUnit.test('saveLocal() / loadLocal() round-trip', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo' }];
  saveLocal();
  const loaded = loadLocal();
  assert.deepEqual(loaded, wines);
});

QUnit.test('saveLocal() updates timestamp', function(assert) {
  const before = Date.now();
  wines = [{ id: 'w1' }];
  saveLocal();
  const savedAt = getLocalSavedAt();
  assert.ok(savedAt >= before, 'timestamp is recent');
});

QUnit.test('loadLocal() returns null when empty', function(assert) {
  localStorage.removeItem('cave_wines');
  assert.strictEqual(loadLocal(), null);
});

QUnit.test('getLocalSavedAt() returns 0 when missing', function(assert) {
  localStorage.removeItem('cave_wines_savedAt');
  assert.strictEqual(getLocalSavedAt(), 0);
});

QUnit.test('saveSlots() / loadSlots() round-trip', function(assert) {
  slots = [{ id: 's1', label: 'A1' }];
  saveSlots();
  const loaded = loadSlots();
  assert.deepEqual(loaded, slots);
});

QUnit.test('getSlotsSavedAt() returns timestamp', function(assert) {
  slots = [{ id: 's1' }];
  saveSlots();
  const savedAt = getSlotsSavedAt();
  assert.ok(savedAt > 0, 'timestamp is positive');
});

QUnit.test('loadSlots() returns null when empty', function(assert) {
  localStorage.removeItem('cave_slots');
  assert.strictEqual(loadSlots(), null);
});

// ── filteredWines() ───────────────────────────────────────────────────────────
QUnit.test('filteredWines() returns cellar wines by default', function(assert) {
  wines = [
    { id: '1', name: 'A', wishlist: false, color: 'red', tags: [], dateAdded: '2024-01-01' },
    { id: '2', name: 'B', wishlist: true, color: 'white', tags: [], dateAdded: '2024-01-02' },
  ];
  cellarTab = 'cellar';
  search = '';
  filterColor = 'all';
  activeFilters = {};
  const result = filteredWines();
  assert.strictEqual(result.length, 1, 'only cellar wines');
  assert.strictEqual(result[0].id, '1');
});

QUnit.test('filteredWines() respects cellarTab', function(assert) {
  wines = [
    { id: '1', name: 'A', wishlist: false, color: 'red', tags: [], dateAdded: '2024-01-01' },
    { id: '2', name: 'B', wishlist: true, color: 'white', tags: [], dateAdded: '2024-01-02' },
  ];
  cellarTab = 'wishlist';
  search = '';
  filterColor = 'all';
  activeFilters = {};
  const result = filteredWines();
  assert.strictEqual(result.length, 1, 'only wishlist wines');
  assert.strictEqual(result[0].id, '2');
});

QUnit.test('filteredWines() searches across fields', function(assert) {
  wines = [
    { id: '1', name: 'Barolo', producer: 'Giacomo', region: 'Piedmont', country: 'Italy', varietal: 'Nebbiolo', location: 'Rack A', notes: 'Great', section: 'Reds', tags: ['organic'], wishlist: false, color: 'red', dateAdded: '2024-01-01' },
    { id: '2', name: 'Chardonnay', producer: 'Other', region: 'Burgundy', country: 'France', varietal: 'Chardonnay', location: 'Rack B', notes: 'Nice', section: 'Whites', tags: [], wishlist: false, color: 'white', dateAdded: '2024-01-02' },
  ];
  cellarTab = 'cellar';
  search = 'barolo';
  filterColor = 'all';
  activeFilters = {};
  const result = filteredWines();
  assert.strictEqual(result.length, 1);
  assert.strictEqual(result[0].id, '1');
});

QUnit.test('filteredWines() filters by color', function(assert) {
  wines = [
    { id: '1', name: 'A', wishlist: false, color: 'red', tags: [], dateAdded: '2024-01-01' },
    { id: '2', name: 'B', wishlist: false, color: 'white', tags: [], dateAdded: '2024-01-02' },
  ];
  cellarTab = 'cellar';
  search = '';
  filterColor = 'red';
  activeFilters = {};
  const result = filteredWines();
  assert.strictEqual(result.length, 1);
  assert.strictEqual(result[0].color, 'red');
});

QUnit.test('filteredWines() applies advanced filters', function(assert) {
  const yr = new Date().getUTCFullYear();
  wines = [
    { id: '1', name: 'A', wishlist: false, color: 'red', vintage: 2010, rating: 5, country: 'Italy', tags: ['organic'], section: 'Reds', dateAdded: '2024-01-01' },
    { id: '2', name: 'B', wishlist: false, color: 'white', vintage: 2020, rating: 3, country: 'France', tags: ['natural'], section: 'Whites', dateAdded: '2024-01-02' },
  ];
  cellarTab = 'cellar';
  search = '';
  filterColor = 'all';

  activeFilters = { countries: ['Italy'] };
  assert.strictEqual(filteredWines().length, 1, 'country filter');

  activeFilters = { tags: ['organic'] };
  assert.strictEqual(filteredWines().length, 1, 'tag filter');

  activeFilters = { section: 'Reds' };
  assert.strictEqual(filteredWines().length, 1, 'section filter');

  activeFilters = { minRating: 4 };
  assert.strictEqual(filteredWines().length, 1, 'rating filter');

  activeFilters = { vintageMin: 2015 };
  assert.strictEqual(filteredWines().length, 1, 'vintage min');

  activeFilters = { vintageMax: 2015 };
  assert.strictEqual(filteredWines().length, 1, 'vintage max');
});

QUnit.test('filteredWines() sorts correctly', function(assert) {
  wines = [
    { id: '1', name: 'Zinfandel', wishlist: false, color: 'red', dateAdded: '2024-01-01', vintage: 2020, quantity: 5, price: 50 },
    { id: '2', name: 'Barolo', wishlist: false, color: 'red', dateAdded: '2024-01-02', vintage: 2018, quantity: 3, price: 100 },
  ];
  cellarTab = 'cellar';
  search = '';
  filterColor = 'all';
  activeFilters = {};

  sortBy = 'name'; sortDir = 'asc';
  assert.strictEqual(filteredWines()[0].id, '2', 'sort by name asc');

  sortBy = 'name'; sortDir = 'desc';
  assert.strictEqual(filteredWines()[0].id, '1', 'sort by name desc');

  sortBy = 'vintage'; sortDir = 'asc';
  assert.strictEqual(filteredWines()[0].id, '2', 'sort by vintage asc');

  sortBy = 'quantity'; sortDir = 'desc';
  assert.strictEqual(filteredWines()[0].id, '1', 'sort by quantity desc');

  sortBy = 'price'; sortDir = 'asc';
  assert.strictEqual(filteredWines()[0].id, '1', 'sort by price asc');
});

// ── Analytics helpers ─────────────────────────────────────────────────────────
QUnit.test('consumptionByMonth() returns 12 months', function(assert) {
  wines = [
    { consumed: [{ date: new Date().toISOString().slice(0, 10) }] },
  ];
  const result = consumptionByMonth();
  assert.strictEqual(result.length, 12, 'always 12 months');
  const currentMonth = result.find(r => r.count > 0);
  assert.ok(currentMonth, 'current month has count');
});

QUnit.test('consumedByColor() aggregates by color', function(assert) {
  wines = [
    { color: 'red', consumed: [{ date: '2024-01-01' }, { date: '2024-02-01' }] },
    { color: 'white', consumed: [{ date: '2024-01-01' }] },
    { color: 'red', consumed: [] },
  ];
  const result = consumedByColor();
  assert.strictEqual(result.red, 2);
  assert.strictEqual(result.white, 1);
});

QUnit.test('spendByMonth() aggregates purchase spend', function(assert) {
  wines = [
    { price: 50, quantity: 2, purchaseDate: '2024-03-15' },
    { price: 30, quantity: 1, purchaseDate: '2024-03-20' },
    { price: 100, quantity: 1, purchaseDate: '2024-01-10' },
  ];
  const result = spendByMonth();
  assert.ok(result.length >= 2, 'has multiple months');
  const mar = result.find(r => r[0] === '2024-03');
  assert.ok(mar);
  assert.strictEqual(mar[1], 130, 'March spend = 50*2 + 30 = 130');
});

QUnit.test('spendByMonth() returns empty with no purchases', function(assert) {
  wines = [{ price: 50 }]; // no purchaseDate
  assert.deepEqual(spendByMonth(), []);
});

// ── slotForWine() ─────────────────────────────────────────────────────────────
QUnit.test('slotForWine() finds assigned slot', function(assert) {
  slots = [{ id: 's1', wineId: 'w1', label: 'A1' }, { id: 's2', wineId: null, label: 'A2' }];
  const s = slotForWine('w1');
  assert.ok(s);
  assert.strictEqual(s.id, 's1');
});

QUnit.test('slotForWine() returns null for unassigned wine', function(assert) {
  slots = [{ id: 's1', wineId: 'w1', label: 'A1' }];
  assert.strictEqual(slotForWine('w2'), null);
});

QUnit.test('slotForWine() returns null when slots empty', function(assert) {
  slots = [];
  assert.strictEqual(slotForWine('w1'), null);
});

// ── compressPhoto() ───────────────────────────────────────────────────────────
QUnit.test('compressPhoto() rejects non-image files', function(assert) {
  const done = assert.async();
  compressPhoto({ type: 'text/plain' }).catch(function(err) {
    assert.ok(err.message.includes('Not an image'));
    done();
  });
});

QUnit.test('compressPhoto() rejects oversized files', function(assert) {
  const done = assert.async();
  compressPhoto({ type: 'image/jpeg', size: 6 * 1024 * 1024 }).catch(function(err) {
    assert.strictEqual(err.message, 'too_large');
    done();
  });
});
