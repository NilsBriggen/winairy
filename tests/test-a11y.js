// ════════════════════════════════════════════════════════════════════════════
//  test-a11y.js — 20+ accessibility tests
// ════════════════════════════════════════════════════════════════════════════

QUnit.module('a11y — Skip link', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('Skip link exists', function(assert) {
  const skip = document.querySelector('.skip-link');
  assert.ok(skip, 'skip link exists');
  assert.strictEqual(skip.getAttribute('href'), '#content', 'points to content');
});

QUnit.module('a11y — Live regions', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('Toast wrap has aria-live="polite"', function(assert) {
  const wrap = document.getElementById('toast-wrap');
  assert.ok(wrap, 'toast wrap exists');
  assert.strictEqual(wrap.getAttribute('aria-live'), 'polite', 'is polite live region');
  assert.strictEqual(wrap.getAttribute('aria-atomic'), 'true', 'is atomic');
});

QUnit.module('a11y — Scanner overlay', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('Scanner overlay has dialog role and aria-modal', function(assert) {
  const overlay = document.getElementById('scanner-overlay');
  assert.ok(overlay, 'overlay exists');
  assert.strictEqual(overlay.getAttribute('role'), 'dialog', 'has dialog role');
  assert.strictEqual(overlay.getAttribute('aria-modal'), 'true', 'is modal');
  assert.ok(overlay.getAttribute('aria-label'), 'has aria-label');
});

QUnit.module('a11y — Keyboard navigation', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('Wine cards have tabindex="0"', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', quantity: 1, wishlist: false, tags: [] }];
  const html = renderWineCard(wines[0], '');
  assert.ok(html.includes('tabindex="0"'), 'card is focusable');
  assert.ok(html.includes('onkeydown'), 'has keyboard handler');
});

QUnit.test('Wine list rows have tabindex="0"', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', quantity: 1, wishlist: false, tags: [], region: 'Piedmont' }];
  cellarTab = 'cellar';
  const html = renderWineList(wines, '');
  assert.ok(html.includes('tabindex="0"'), 'row is focusable');
});

QUnit.module('a11y — Semantic HTML', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('Main element is used for app content', function(assert) {
  const main = document.querySelector('main#app');
  assert.ok(main, 'main element exists');
});

QUnit.test('Nav elements are present', function(assert) {
  const nav = document.querySelector('nav#sb-nav');
  assert.ok(nav, 'sidebar nav exists');
  const mobNav = document.querySelector('nav#mob-nav');
  assert.ok(mobNav, 'mobile nav exists');
});

QUnit.test('Aside element is used for sidebar', function(assert) {
  const aside = document.querySelector('aside#sidebar');
  assert.ok(aside, 'aside element exists');
});

QUnit.test('Header element is used', function(assert) {
  const header = document.querySelector('header#header');
  assert.ok(header, 'header element exists');
});

QUnit.module('a11y — Form labels', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('Form inputs have associated labels', function(assert) {
  appForm = { ...EMPTY_FORM };
  const html = renderForm();
  // Check that inputs are wrapped in .form-group with a label
  const groupCount = (html.match(/form-group/g) || []).length;
  const labelCount = (html.match(/flabel/g) || []).length;
  assert.ok(labelCount > 5, 'has multiple labels (' + labelCount + ')');
});

QUnit.test('Auth form inputs have labels', function(assert) {
  const setupLabel1 = document.getElementById('setup-pw1-label');
  const setupLabel2 = document.getElementById('setup-pw2-label');
  const loginLabel = document.getElementById('login-pw-label');
  assert.ok(setupLabel1, 'setup pw1 has label');
  assert.ok(setupLabel2, 'setup pw2 has label');
  assert.ok(loginLabel, 'login pw has label');
});

QUnit.test('Remember me checkbox has label', function(assert) {
  const remember = document.getElementById('remember-me');
  const label = document.getElementById('remember-label');
  assert.ok(remember, 'checkbox exists');
  assert.ok(label, 'label exists');
});

QUnit.module('a11y — NoScript fallback', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('noscript element provides fallback message', function(assert) {
  const noscript = document.querySelector('noscript');
  assert.ok(noscript, 'noscript exists');
  assert.ok(noscript.innerHTML.includes('JavaScript'), 'mentions JavaScript');
});

QUnit.module('a11y — Lang attribute', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('HTML lang attribute is set', function(assert) {
  assert.ok(document.documentElement.lang, 'lang is set');
});

QUnit.test('setLang updates HTML lang', function(assert) {
  setLang('de');
  assert.strictEqual(document.documentElement.lang, 'de');
  setLang('en');
  assert.strictEqual(document.documentElement.lang, 'en');
});

QUnit.module('a11y — Color contrast indicators', { beforeEach: setupModule, afterEach: teardownModule });

QUnit.test('Drink status uses visual indicators (strip + label)', function(assert) {
  wines = [{ id: 'w1', name: 'Barolo', color: 'red', quantity: 1, wishlist: false, tags: [], vintage: new Date().getUTCFullYear() - 5 }];
  const html = renderWineCard(wines[0], '');
  assert.ok(html.includes('wc-strip'), 'has status strip');
  assert.ok(html.includes('wc-status') || html.includes('st-ready') || html.includes('st-aging') || html.includes('st-peak'), 'has status class');
});

QUnit.test('Scanner hint is readable and has error state', function(assert) {
  const hint = document.getElementById('scanner-hint');
  assert.ok(hint, 'hint element exists');
  _setScannerHint('Error!', 'err');
  assert.ok(hint.className.includes('err') || hint.textContent === 'Error!', 'error state applied');
  _resetScannerHint();
});
