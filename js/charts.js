/**
 * Phase 10: Enhanced Charts & Visualizations
 * Initializes Chart.js graphs for Dashboard and Stats views.
 */

let activeCharts = [];

function destroyCharts() {
  activeCharts.forEach(c => {
    try { c.destroy(); } catch(e) {}
  });
  activeCharts = [];
}

window.initCharts = function(retries = 0) {
  destroyCharts();

  if (!window.Chart) {
    if (retries < 5) {
      setTimeout(() => window.initCharts(retries + 1), 200);
    } else {
      console.warn("Chart.js not loaded.");
    }
    return;
  }

  const isDark = document.documentElement.getAttribute('data-theme') !== 'light';

  const textColor  = isDark ? 'rgba(240, 230, 208, 0.7)' : 'rgba(40, 30, 20, 0.65)';
  const gridColor  = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.06)';
  const tooltipBg  = isDark ? 'rgba(21, 17, 13, 0.95)'   : 'rgba(255, 252, 245, 0.97)';
  const tooltipText = isDark ? '#f0e6d0'                  : '#2a1f14';
  const borderColor = isDark ? '#1d1710'                  : '#f5efe6';

  Chart.defaults.color = textColor;
  Chart.defaults.font.family = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';
  Chart.defaults.font.size = 12;

  // Extract data from the global 'wines' array and utils
  const activeWines = window.wines ? window.wines.filter(w => !w.wishlist) : [];
  if (activeWines.length === 0) return;

  const tot = window.totalBottles ? window.totalBottles() : 0;
  const cc = window.colorCounts ? window.colorCounts() : {};

  // 1. Dashboard Color Chart (Doughnut)
  const ctxDashColor = document.getElementById('chartDashColor');
  if (ctxDashColor) {
    const labels = [];
    const data = [];
    const bgColors = [];

    Object.entries(window.WT || {}).forEach(([k, v]) => {
      if (cc[k] > 0) {
        labels.push(window.t ? window.t('color_' + k) : k);
        data.push(cc[k]);
        bgColors.push(v.dot);
      }
    });

    if (data.length > 0) {
      activeCharts.push(new Chart(ctxDashColor, {
        type: 'doughnut',
        data: {
          labels: labels,
          datasets: [{
            data: data,
            backgroundColor: bgColors,
            borderWidth: 2,
            borderColor: borderColor
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '65%',
          plugins: {
            legend: { 
              position: 'right', 
              labels: { 
                boxWidth: 12, 
                usePointStyle: true,
                padding: 15
              } 
            },
            tooltip: { 
              backgroundColor: tooltipBg, 
              titleColor: tooltipText, 
              bodyColor: tooltipText,
              callbacks: {
                label: function(context) {
                  let label = context.label || '';
                  if (label) label += ': ';
                  const val = context.raw;
                  const percentage = Math.round((val / tot) * 100);
                  return label + val + ' (' + percentage + '%)';
                }
              }
            }
          }
        }
      }));
    } else {
      ctxDashColor.parentElement.innerHTML = `<div style="color:var(--txt3);font-size:12.5px">${window.t ? window.t('no_data') : 'No data'}</div>`;
    }
  }

  // 2. Stats Color Chart (Bar)
  const ctxColor = document.getElementById('chartColor');
  if (ctxColor) {
    const labels = [];
    const data = [];
    const bgColors = [];

    Object.entries(window.WT || {}).forEach(([k, v]) => {
      labels.push(window.t ? window.t('color_' + k) : k);
      data.push(cc[k] || 0);
      bgColors.push(v.dot);
    });

    activeCharts.push(new Chart(ctxColor, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: window.t ? window.t('stat_bottles') : 'Bottles',
          data: data,
          backgroundColor: bgColors,
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y', // horizontal bar chart
        plugins: {
          legend: { display: false },
          tooltip: { backgroundColor: tooltipBg, titleColor: tooltipText, bodyColor: tooltipText }
        },
        scales: {
          x: { beginAtZero: true, grid: { color: gridColor }, ticks: { stepSize: 1 } },
          y: { grid: { display: false } }
        }
      }
    }));
  }

  // 3. Stats Country Chart (Bar)
  const ctxCountry = document.getElementById('chartCountry');
  if (ctxCountry) {
    const countriesMap = activeWines.reduce((m, w) => {
      if (w.country) m.set(w.country, (m.get(w.country) || 0) + w.quantity);
      return m;
    }, new Map());
    
    const countries = [...countriesMap].sort((a,b) => b[1]-a[1]).slice(0, 8);
    
    if (countries.length > 0) {
      activeCharts.push(new Chart(ctxCountry, {
        type: 'bar',
        data: {
          labels: countries.map(c => c[0]),
          datasets: [{
            label: window.t ? window.t('stat_bottles') : 'Bottles',
            data: countries.map(c => c[1]),
            backgroundColor: isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(80, 60, 40, 0.25)',
            borderRadius: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: { backgroundColor: tooltipBg, titleColor: tooltipText, bodyColor: tooltipText }
          },
          scales: {
            y: { beginAtZero: true, grid: { color: gridColor }, ticks: { stepSize: 1 } },
            x: { grid: { display: false } }
          }
        }
      }));
    }
  }

  // 4. Stats Decade Chart (Bar)
  const ctxDecade = document.getElementById('chartDecade');
  if (ctxDecade) {
    const vintageGroups = activeWines.filter(w=>w.vintage).reduce((acc, w) => {
      const d = Math.floor(w.vintage / 10) * 10;
      acc[d] = (acc[d] || 0) + w.quantity;
      return acc;
    }, {});
    
    const vgs = Object.entries(vintageGroups).sort((a,b) => +a[0] - +b[0]);

    if (vgs.length > 0) {
      activeCharts.push(new Chart(ctxDecade, {
        type: 'bar',
        data: {
          labels: vgs.map(v => v[0] + 's'),
          datasets: [{
            label: window.t ? window.t('stat_bottles') : 'Bottles',
            data: vgs.map(v => v[1]),
            backgroundColor: 'rgba(212, 175, 55, 0.7)', // var(--gold) equivalent
            borderRadius: 4
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: { backgroundColor: tooltipBg, titleColor: tooltipText, bodyColor: tooltipText }
          },
          scales: {
            y: { beginAtZero: true, grid: { color: gridColor }, ticks: { stepSize: 1 } },
            x: { grid: { display: false } }
          }
        }
      }));
    }
  }
};
