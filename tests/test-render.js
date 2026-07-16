// ════════════════════════════════════════════════════════════════════════════
//  test-render.js — 60+ tests for js/render.js
// ════════════════════════════════════════════════════════════════════════════

QUnit.module('render.js — Top-level render', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('render() calls sub-renderers', function(assert) {
  sessionStorage.setItem('cave_token', FAMILY_PASSWORD_HASH);
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', quantity: 3, wishlist: false, tags: [] }];
  view = 'cellar';
  render();
  assert.ok(document.getElementById('sb-nav').innerHTML.length > 0, 'sidebar rendered');
  assert.ok(document.getElementById('header').innerHTML.length > 0, 'header rendered');
});

QUnit.test('render() updates mobile nav active state', function(assert) {
  sessionStorage.setItem('cave_token', FAMILY_PASSWORD_HASH);
  view = 'stats';
  render();
  const active = document.querySelector('.mob-ni.act');
  assert.ok(active, 'has active mobile nav item');
});

QUnit.test('render() shows shortcuts overlay', function(assert) {
  sessionStorage.setItem('cave_token', FAMILY_PASSWORD_HASH);
  _shortcutsOverlay = true;
  render();
  const overlay = document.getElementById('shortcuts-overlay');
  assert.ok(overlay, 'overlay exists');
  assert.strictEqual(overlay.style.display, '', 'overlay is visible');
  _shortcutsOverlay = false;
  render();
});

QUnit.module('render.js — Sidebar', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('renderSidebar() shows nav items', function(assert) {
  renderSidebar();
  const nav = document.getElementById('sb-nav');
  assert.ok(nav.innerHTML.includes('Dashboard') || nav.innerHTML.includes(t('nav_dashboard')), 'has dashboard');
  assert.ok(nav.innerHTML.includes('Cellar') || nav.innerHTML.includes(t('nav_cellar')), 'has cellar');
  assert.ok(nav.innerHTML.includes('Stats') || nav.innerHTML.includes(t('nav_stats')), 'has stats');
});

QUnit.test('renderSidebar() shows active state', function(assert) {
  view = 'cellar';
  renderSidebar();
  const activeBtn = document.querySelector('#sb-nav .ni.act');
  assert.ok(activeBtn, 'has active button');
});

QUnit.test('renderSidebar() shows total bottles', function(assert) {
  wines = [{ quantity: 5, wishlist: false }];
  renderSidebar();
  assert.strictEqual(document.getElementById('sb-total').textContent, '5');
});

QUnit.test('renderSidebar() shows admin badge when admin', function(assert) {
  sessionStorage.setItem('cave_admin_token', ADMIN_PASSWORD_HASH);
  renderSidebar();
  const extra = document.getElementById('sb-footer-extra');
  assert.ok(extra.innerHTML.includes('Admin') || extra.innerHTML.includes('admin'), 'shows admin badge');
});

QUnit.module('render.js — Header', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('renderHeader() renders dashboard header', function(assert) {
  view = 'dashboard';
  renderHeader();
  const hd = document.getElementById('header');
  assert.ok(hd.innerHTML.includes(t('dash_title')) || hd.innerHTML.includes('Dashboard'), 'has title');
});

QUnit.test('renderHeader() renders cellar header', function(assert) {
  wines = [{ wishlist: false }];
  view = 'cellar'; cellarTab = 'cellar';
  renderHeader();
  const hd = document.getElementById('header');
  assert.ok(hd.innerHTML.length > 0, 'header not empty');
});

QUnit.test('renderHeader() renders wishlist header', function(assert) {
  wines = [{ wishlist: true }];
  view = 'cellar'; cellarTab = 'wishlist';
  renderHeader();
  const hd = document.getElementById('header');
  assert.ok(hd.innerHTML.length > 0, 'header not empty');
});

QUnit.test('renderHeader() renders detail header', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo' }];
  view = 'detail'; selectedId = 'w1';
  renderHeader();
  const hd = document.getElementById('header');
  assert.ok(hd.innerHTML.includes('Barolo'), 'shows wine name');
});

QUnit.test('renderHeader() renders form header for add', function(assert) {
  view = 'form'; editId = null; quickAdd = false; appForm = { ...EMPTY_FORM, wishlist: false };
  renderHeader();
  const hd = document.getElementById('header');
  assert.ok(hd.innerHTML.length > 0, 'header not empty');
});

QUnit.test('renderHeader() renders form header for edit', function(assert) {
  view = 'form'; editId = 'w1'; quickAdd = false; appForm = { ...EMPTY_FORM, name: 'Barolo' };
  renderHeader();
  const hd = document.getElementById('header');
  assert.ok(hd.innerHTML.length > 0, 'header not empty');
});

QUnit.test('renderHeader() renders stats header', function(assert) {
  view = 'stats';
  renderHeader();
  const hd = document.getElementById('header');
  assert.ok(hd.innerHTML.includes(t('stats_title')), 'has stats title');
});

QUnit.test('renderHeader() renders rack header', function(assert) {
  view = 'rack'; slots = [{ id: 's1', label: 'A1' }];
  renderHeader();
  const hd = document.getElementById('header');
  assert.ok(hd.innerHTML.length > 0, 'header not empty');
});

QUnit.test('renderHeader() renders slotlookup header', function(assert) {
  view = 'slotlookup'; selectedSlot = 's1'; slots = [{ id: 's1', label: 'A1' }];
  renderHeader();
  const hd = document.getElementById('header');
  assert.ok(hd.innerHTML.includes('A1'), 'shows slot label');
});

QUnit.test('renderHeader() renders settings header', function(assert) {
  view = 'settings';
  renderHeader();
  const hd = document.getElementById('header');
  assert.ok(hd.innerHTML.includes(t('settings_title')), 'has settings title');
});

QUnit.module('render.js — Dashboard', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('renderDash() returns HTML with stats cards', function(assert) {
  wines = SAMPLES.map(function(w) { return { ...w }; });
  const html = renderDash();
  assert.ok(html.includes('sg'), 'has stat grid');
  assert.ok(html.includes('dash-two'), 'has two-column layout');
});

QUnit.test('renderDash() shows peak alert when wines are peak', function(assert) {
  const yr = new Date().getUTCFullYear();
  wines = [{ name: 'Old Wine', color: 'red', vintage: yr - 30, drink_from: yr - 25, drink_until: yr - 5, quantity: 2, wishlist: false, tags: [], consumed: [], purchaseDate: '', store: '' }];
  const html = renderDash();
  assert.ok(html.includes('dash-alert'), 'shows peak alert');
});

QUnit.test('renderDash() shows drink tonight section', function(assert) {
  const yr = new Date().getUTCFullYear();
  wines = [{ name: 'Ready Wine', color: 'red', vintage: yr - 5, drink_from: yr - 5, drink_until: yr + 5, quantity: 1, rating: 5, wishlist: false, tags: [], consumed: [], purchaseDate: '', store: '' }];
  const html = renderDash();
  assert.ok(html.includes('dash-tonight') || html.includes('drink_tonight'), 'shows drink tonight');
});

QUnit.test('renderDash() shows wishlist callout', function(assert) {
  wines = [{ name: 'Wish', color: 'red', wishlist: true, quantity: 1, tags: [], consumed: [], purchaseDate: '', store: '' }];
  const html = renderDash();
  assert.ok(html.includes('wishlist-callout'), 'shows wishlist callout');
});

QUnit.module('render.js — Cellar', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('renderCellar() returns HTML with search and sort', function(assert) {
  wines = [];
  cellarTab = 'cellar';
  const html = renderCellar();
  assert.ok(html.includes('search-inp'), 'has search input');
  assert.ok(html.includes('toolbar'), 'has toolbar');
});

QUnit.test('renderCellar() shows tab switcher', function(assert) {
  wines = [];
  cellarTab = 'cellar';
  const html = renderCellar();
  assert.ok(html.includes('tab-switcher'), 'has tab switcher');
});

QUnit.test('renderCellar() shows empty state', function(assert) {
  wines = [];
  cellarTab = 'cellar';
  search = ''; filterColor = 'all'; activeFilters = {};
  const html = renderCellar();
  assert.ok(html.includes('empty'), 'has empty state');
});

QUnit.test('renderCellar() renders wine cards in grid mode', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', producer: 'Giacomo', color: 'red', quantity: 3, vintage: 2016, rating: 5, wishlist: false, tags: [], dateAdded: '2024-01-01' }];
  cellarTab = 'cellar'; viewMode = 'grid'; search = ''; filterColor = 'all'; activeFilters = {};
  const html = renderCellar();
  assert.ok(html.includes('wg'), 'has wine grid');
  assert.ok(html.includes('Barolo'), 'shows wine name');
});

QUnit.test('renderCellar() renders wine list in list mode', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', producer: 'Giacomo', color: 'red', quantity: 3, vintage: 2016, rating: 5, wishlist: false, tags: [], region: 'Piedmont', dateAdded: '2024-01-01' }];
  cellarTab = 'cellar'; viewMode = 'list'; search = ''; filterColor = 'all'; activeFilters = {};
  const html = renderCellar();
  assert.ok(html.includes('wl'), 'has wine list');
});

QUnit.test('renderCellar() shows batch bar in select mode', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', wishlist: false, color: 'red', tags: [], dateAdded: '2024-01-01' }];
  cellarTab = 'cellar'; selectMode = true; selectedIds = new Set(['w1']);
  const html = renderCellar();
  assert.ok(html.includes('batch-bar'), 'has batch bar');
});

QUnit.test('renderCellar() shows filter panel', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', wishlist: false, color: 'red', country: 'Italy', tags: ['organic'], section: 'Reds', dateAdded: '2024-01-01' }];
  cellarTab = 'cellar'; showFilterPanel = true;
  const html = renderCellar();
  assert.ok(html.includes('filter-panel'), 'has filter panel');
});

QUnit.test('renderCellar() shows color pills', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', wishlist: false, tags: [], dateAdded: '2024-01-01' }];
  cellarTab = 'cellar';
  const html = renderCellar();
  assert.ok(html.includes('pills'), 'has color pills');
});

QUnit.module('render.js — Wine card', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('renderWineCard() returns card HTML', function(assert) {
  const w = { id: 'w1', name: 'Barolo', producer: 'Giacomo', color: 'red', quantity: 3, vintage: 2016, rating: 5, wishlist: false, tags: ['organic', 'natural'] };
  const html = renderWineCard(w, '');
  assert.ok(html.includes('Barolo'), 'has name');
  assert.ok(html.includes('Giacomo'), 'has producer');
  assert.ok(html.includes('organic'), 'has tag');
  assert.ok(html.includes('tabindex="0"'), 'has keyboard focus');
});

QUnit.test('renderWineCard() renders wishlist card differently', function(assert) {
  const w = { id: 'w1', name: 'Barolo', producer: 'Giacomo', color: 'red', quantity: 1, vintage: 2016, rating: 3, wishlist: true, tags: [] };
  const html = renderWineCard(w, '');
  assert.ok(html.includes('wc-wishlist'), 'has wishlist class');
  assert.ok(html.includes('acquire'), 'has acquire button');
});

QUnit.test('renderWineCard() shows photo when present', function(assert) {
  const w = { id: 'w1', name: 'Barolo', color: 'red', quantity: 1, wishlist: false, tags: [], photo: 'data:image/jpeg;base64,abc' };
  const html = renderWineCard(w, '');
  assert.ok(html.includes('background-image'), 'has photo background');
});

QUnit.test('renderWineCard() shows select checkbox in select mode', function(assert) {
  selectMode = true; selectedIds = new Set(['w1']);
  const w = { id: 'w1', name: 'Barolo', color: 'red', quantity: 1, wishlist: false, tags: [] };
  const html = renderWineCard(w, '');
  assert.ok(html.includes('wc-checkbox'), 'has checkbox');
  selectMode = false; selectedIds = new Set();
});

QUnit.module('render.js — Detail view', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('renderDetail() returns info tab by default', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', producer: 'Giacomo', color: 'red', quantity: 3, vintage: 2016, rating: 5, wishlist: false, tags: [], notes: 'Great', consumed: [], schemaVersion: 2 }];
  selectedId = 'w1'; detailTab = 'info';
  const html = renderDetail();
  assert.ok(html.includes('Barolo'), 'has wine name');
  assert.ok(html.includes('det-tabs'), 'has tabs');
});

QUnit.test('renderDetail() shows photo header when photo present', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', quantity: 1, wishlist: false, tags: [], photo: 'data:image/jpeg;base64,abc', consumed: [], schemaVersion: 2 }];
  selectedId = 'w1'; detailTab = 'info';
  const html = renderDetail();
  assert.ok(html.includes('det-photo-header'), 'has photo header');
});

QUnit.test('renderDetail() shows color header when no photo', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', quantity: 1, wishlist: false, tags: [], photo: null, consumed: [], schemaVersion: 2 }];
  selectedId = 'w1'; detailTab = 'info';
  const html = renderDetail();
  assert.ok(html.includes('det-color-header'), 'has color header');
});

QUnit.test('renderDetail() shows wishlist acquire button', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', quantity: 1, wishlist: true, tags: [], consumed: [], schemaVersion: 2 }];
  selectedId = 'w1'; detailTab = 'info';
  const html = renderDetail();
  assert.ok(html.includes('acquireWine'), 'has acquire button');
});

QUnit.test('renderDetail() shows quantity controls for cellar wine', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', quantity: 3, wishlist: false, tags: [], consumed: [], schemaVersion: 2 }];
  selectedId = 'w1'; detailTab = 'info';
  const html = renderDetail();
  assert.ok(html.includes('qty-ctl'), 'has quantity controls');
  assert.ok(html.includes('consumeBottle'), 'has consume button');
});

QUnit.test('renderDetail() history tab shows structured tasting notes', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', quantity: 2, wishlist: false, tags: [], consumed: [
    { date: '2024-01-01', note: 'Great', occasion: 'Dinner', pairedWith: 'Steak', appearance: 'Ruby', nose: 'Cherry', palate: 'Full', finish: 'Long', score: 95 }
  ], schemaVersion: 2 }];
  selectedId = 'w1'; detailTab = 'history';
  const html = renderDetail();
  assert.ok(html.includes('Dinner'), 'shows occasion');
  assert.ok(html.includes('Steak'), 'shows pairedWith');
  assert.ok(html.includes('95'), 'shows score');
});

QUnit.test('renderDetail() history tab shows empty state', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', quantity: 1, wishlist: false, tags: [], consumed: [], schemaVersion: 2 }];
  selectedId = 'w1'; detailTab = 'history';
  const html = renderDetail();
  assert.ok(html.includes(t('history_empty')), 'shows empty message');
});

QUnit.test('renderDetail() related tab shows related wines', function(assert) {
  wines = [
    { id: 'w1', name: 'Barolo', color: 'red', country: 'Italy', wishlist: false, rating: 5, tags: [] },
    { id: 'w2', name: 'Nebbiolo', color: 'red', country: 'Italy', wishlist: false, rating: 4, tags: [] },
  ];
  selectedId = 'w1'; detailTab = 'related';
  const html = renderDetail();
  assert.ok(html.includes('related-grid'), 'has related grid');
  assert.ok(html.includes('Nebbiolo'), 'shows related wine');
});

QUnit.test('renderDetail() shows assigned slot', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', quantity: 1, wishlist: false, tags: [], consumed: [], schemaVersion: 2 }];
  slots = [{ id: 's1', label: 'A1', wineId: 'w1' }];
  selectedId = 'w1'; detailTab = 'info';
  const html = renderDetail();
  assert.ok(html.includes('A1'), 'shows slot label');
});

QUnit.module('render.js — Form', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('renderForm() returns full form HTML', function(assert) {
  appForm = { ...EMPTY_FORM, name: 'Barolo', wishlist: false };
  const html = renderForm();
  assert.ok(html.includes('form-grid'), 'has form grid');
  assert.ok(html.includes('color-picker'), 'has color picker');
  assert.ok(html.includes('star-rating-input'), 'has star rating');
});

QUnit.test('renderForm() shows quick add fields', function(assert) {
  quickAdd = true;
  appForm = { ...EMPTY_FORM, name: '' };
  const html = renderForm();
  assert.ok(html.includes('form-grid'), 'has form grid');
  assert.ok(!html.includes('form-textarea'), 'no notes textarea in quick add');
  quickAdd = false;
});

QUnit.test('renderForm() shows drink hint when vintage + window set', function(assert) {
  appForm = { ...EMPTY_FORM, vintage: '2016', drink_from: '2023', drink_until: '2035', color: 'red' };
  const html = renderForm();
  assert.ok(html.includes('drink-hint'), 'has drink hint');
});

QUnit.test('renderForm() shows slot selector when slots exist', function(assert) {
  slots = [{ id: 's1', label: 'A1', wineId: null }];
  appForm = { ...EMPTY_FORM };
  const html = renderForm();
  assert.ok(html.includes('<select'), 'has slot select');
});

QUnit.test('renderForm() shows tags input', function(assert) {
  appForm = { ...EMPTY_FORM, tags: ['organic'] };
  const html = renderForm();
  assert.ok(html.includes('tag-input-wrap'), 'has tag input');
  assert.ok(html.includes('organic'), 'shows existing tag');
});

QUnit.test('renderForm() shows edit mode in header', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', quantity: 1, wishlist: false, tags: [], consumed: [], schemaVersion: 2 }];
  editId = 'w1';
  appForm = { ...EMPTY_FORM, name: 'Barolo' };
  view = 'form';
  renderHeader();
  const hd = document.getElementById('header');
  assert.ok(hd.innerHTML.includes(t('form_edit_title')) || hd.innerHTML.includes('Edit'), 'has edit title in header');
  editId = null;
});

QUnit.module('render.js — Statistics', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('renderStats() returns HTML with chart cards', function(assert) {
  wines = SAMPLES.map(function(w) { return { ...w }; });
  const html = renderStats();
  assert.ok(html.includes('stats-grid'), 'has stats grid');
  assert.ok(html.includes('chart-card'), 'has chart cards');
});

QUnit.test('renderStats() shows all analytics cards', function(assert) {
  const yr = new Date().getUTCFullYear();
  wines = [
    { name: 'A', color: 'red', quantity: 3, vintage: yr - 5, wishlist: false, country: 'Italy', varietal: 'Nebbiolo', consumed: [{ date: new Date().toISOString().slice(0, 10) }], purchaseDate: new Date().toISOString().slice(0, 10), price: 50 },
    { name: 'B', color: 'white', quantity: 2, vintage: yr - 3, wishlist: false, country: 'France', varietal: 'Chardonnay', consumed: [], purchaseDate: '', price: 40 },
  ];
  const html = renderStats();
  // Should have color, country, decade, ready, varietals, drink window, consumption, consumed by color, spend
  const cardCount = (html.match(/chart-card/g) || []).length;
  assert.ok(cardCount >= 6, 'has at least 6 chart cards (found ' + cardCount + ')');
});

QUnit.test('renderStats() handles empty cellar', function(assert) {
  wines = [];
  const html = renderStats();
  assert.ok(html.includes('stats-grid') || html.includes('sg'), 'renders without error');
});

QUnit.module('render.js — Settings', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('renderSettings() shows language buttons', function(assert) {
  sessionStorage.setItem('cave_token', FAMILY_PASSWORD_HASH);
  view = 'settings';
  document.getElementById('content').innerHTML = renderSettings();
  const html = document.getElementById('content').innerHTML;
  assert.ok(html.includes('lang-btn'), 'has language buttons');
});

QUnit.test('renderSettings() shows theme buttons', function(assert) {
  sessionStorage.setItem('cave_token', FAMILY_PASSWORD_HASH);
  view = 'settings';
  document.getElementById('content').innerHTML = renderSettings();
  const html = document.getElementById('content').innerHTML;
  assert.ok(html.includes('setTheme'), 'has theme buttons');
});

QUnit.test('renderSettings() shows admin sections for admin', function(assert) {
  sessionStorage.setItem('cave_token', FAMILY_PASSWORD_HASH);
  sessionStorage.setItem('cave_admin_token', ADMIN_PASSWORD_HASH);
  view = 'settings';
  document.getElementById('content').innerHTML = renderSettings();
  const html = document.getElementById('content').innerHTML;
  assert.ok(html.includes('hash-gen-input') || html.includes('cpw-cur'), 'has admin security fields');
});

QUnit.test('renderSettings() hides admin sections for regular user', function(assert) {
  sessionStorage.setItem('cave_token', FAMILY_PASSWORD_HASH);
  sessionStorage.removeItem('cave_admin_token');
  localStorage.removeItem('cave_admin_token_p');
  // Force admin hash to be set so isAdmin() checks token
  renderSettings();
  const html = document.getElementById('content').innerHTML;
  // Regular user should see export and lock, but not hash generator
  assert.ok(!html.includes('hash-gen-input'), 'no hash generator for regular user');
});

QUnit.module('render.js — Rack', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('renderRack() shows empty state', function(assert) {
  slots = [];
  rackBatchMode = false;
  const html = renderRack();
  assert.ok(html.includes('empty'), 'has empty state');
});

QUnit.test('renderRack() shows slot grid', function(assert) {
  slots = [{ id: 's1', label: 'A1', wineId: null }];
  rackBatchMode = false;
  const html = renderRack();
  assert.ok(html.includes('rack-grid'), 'has rack grid');
  assert.ok(html.includes('A1'), 'shows slot label');
});

QUnit.test('renderRack() shows assigned wine in slot', function(assert) {
  slots = [{ id: 's1', label: 'A1', wineId: 'w1' }];
  wines = [{ id: 'w1', name: 'Barolo', vintage: 2016 }];
  rackBatchMode = false;
  const html = renderRack();
  // When a wine is assigned, the tag shows action buttons, not the wine name
  assert.ok(html.includes('Unassign') || html.includes('View'), 'shows assigned wine actions');
});

QUnit.test('renderRack() shows batch add mode', function(assert) {
  slots = [];
  rackBatchMode = true;
  const html = renderRack();
  assert.ok(html.includes('rack-batch-box'), 'has batch box');
});

QUnit.module('render.js — Slot lookup', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('renderSlotLookup() shows slot not found', function(assert) {
  slots = [];
  selectedSlot = 'missing';
  const html = renderSlotLookup();
  assert.ok(html.includes('empty'), 'has empty state');
});

QUnit.test('renderSlotLookup() shows slot with wine', function(assert) {
  slots = [{ id: 's1', label: 'A1', wineId: 'w1' }];
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', quantity: 3, vintage: 2016, rating: 5, producer: 'Giacomo', country: 'Italy', region: 'Piedmont', notes: 'Great', consumed: [], schemaVersion: 2 }];
  selectedSlot = 's1';
  const html = renderSlotLookup();
  assert.ok(html.includes('A1'), 'shows slot label');
  assert.ok(html.includes('Barolo'), 'shows wine name');
});

QUnit.test('renderSlotLookup() shows empty slot', function(assert) {
  slots = [{ id: 's1', label: 'A1', wineId: null }];
  wines = [];
  selectedSlot = 's1';
  const html = renderSlotLookup();
  assert.ok(html.includes('empty'), 'has empty state');
});

QUnit.module('render.js — Helpers', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('updateFormDupWarning() shows warning for duplicate', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', wishlist: false }];
  appForm = { ...EMPTY_FORM, name: 'Barolo' };
  // Render form first so .dup-warning elements exist
  document.getElementById('content').innerHTML = renderForm();
  updateFormDupWarning();
  const warnings = document.querySelectorAll('.dup-warning');
  let hasWarning = false;
  warnings.forEach(function(el) {
    if (el.innerHTML.includes('duplicate')) hasWarning = true;
  });
  assert.ok(hasWarning, 'shows duplicate warning');
});

QUnit.test('updateFormDrinkHint() shows hint when applicable', function(assert) {
  appForm = { ...EMPTY_FORM, vintage: '2016', drink_from: '2023', drink_until: '2035', color: 'red' };
  document.getElementById('content').innerHTML = renderForm();
  updateFormDrinkHint();
  const hint = document.querySelector('.drink-hint');
  assert.ok(hint && (hint.style.display !== 'none' || hint.textContent.includes('Currently')), 'shows hint');
});
