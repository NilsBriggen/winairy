// ════════════════════════════════════════════════════════════════════════════
//  Minimal Chart.js mock for tests
// ════════════════════════════════════════════════════════════════════════════

window.Chart = function(ctx, config) {
  this.ctx = ctx;
  this.config = config;
  this.destroyed = false;
};

window.Chart.prototype.destroy = function() {
  this.destroyed = true;
};

window.Chart.defaults = {
  color: '#000',
  font: { family: 'sans-serif', size: 12 }
};
