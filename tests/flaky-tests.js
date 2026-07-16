// Simple async tests to identify which loaded script causes the abort
QUnit.module('Bisection', { beforeEach: setupModule, afterEach: teardownModule });
for (let i = 1; i <= 12; i++) {
  QUnit.test('async test ' + i, async function(assert) {
    console.log('  body:', i);
    await Promise.resolve();
    console.log('  done:', i);
    assert.ok(true);
  });
}
