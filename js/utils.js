// ════════════════════════════════════════════════════════════════════════════
//  utils.js — constants, icons, and pure utility functions
// ════════════════════════════════════════════════════════════════════════════

// ── Wine type definitions ─────────────────────────────────────────────────────
const WT = {
  red:       { label:'Red',       dot:'#c0392b', bg:'rgba(192,57,43,0.13)',  tc:'#d9695a', df:[5,20]  },
  white:     { label:'White',     dot:'#c9a84c', bg:'rgba(201,168,76,0.13)', tc:'#c9a84c', df:[1,8]   },
  rosé:      { label:'Rosé',      dot:'#d4537e', bg:'rgba(212,83,126,0.13)', tc:'#d4789a', df:[1,4]   },
  sparkling: { label:'Sparkling', dot:'#5b9bd5', bg:'rgba(91,155,213,0.13)', tc:'#7bb3e0', df:[1,8]   },
  dessert:   { label:'Dessert',   dot:'#d4860a', bg:'rgba(212,134,10,0.13)', tc:'#d4a040', df:[5,30]  },
  fortified: { label:'Fortified', dot:'#8b6040', bg:'rgba(139,96,64,0.13)',  tc:'#b08060', df:[5,50]  },
};

// ── Sample data (shown on first launch) ───────────────────────────────────────
const SAMPLES = [
  { id:'s1', name:'Barolo',                   producer:'Giacomo Conterno',  vintage:2016, varietal:'Nebbiolo',          region:'Piedmont',  country:'Italy',   color:'red',       location:'Rack A · Shelf 2 · Slot 4', quantity:6,  price:85,  drink_from:2023, drink_until:2035, rating:5, notes:'Deep garnet. Tar, roses, earthy. Long cellar potential.',       dateAdded:'2023-11-10', tags:[], section:'', photo:null, consumed:[], purchaseDate:'', store:'' },
  { id:'s2', name:'Puligny-Montrachet',        producer:'Domaine Leflaive', vintage:2019, varietal:'Chardonnay',         region:'Burgundy',  country:'France',  color:'white',     location:'Rack A · Shelf 1 · Slot 2', quantity:3,  price:120, drink_from:2022, drink_until:2030, rating:5, notes:'Mineral, precise, hazelnut finish.',                             dateAdded:'2023-09-05', tags:[], section:'', photo:null, consumed:[], purchaseDate:'', store:'' },
  { id:'s3', name:'Châteauneuf-du-Pape',       producer:'Château Rayas',    vintage:2017, varietal:'Grenache',           region:'Rhône',     country:'France',  color:'red',       location:'Rack B · Shelf 3 · Slot 1', quantity:4,  price:160, drink_from:2027, drink_until:2038, rating:4, notes:'Complex, ethereal. Needs several more years.',                  dateAdded:'2024-01-22', tags:[], section:'', photo:null, consumed:[], purchaseDate:'', store:'' },
  { id:'s4', name:'Rías Baixas',               producer:'Do Ferreiro',       vintage:2022, varietal:'Albariño',           region:'Galicia',   country:'Spain',   color:'white',     location:'Rack A · Shelf 1 · Slot 7', quantity:12, price:24,  drink_from:2023, drink_until:2026, rating:3, notes:'Crisp, saline, fresh.',                                         dateAdded:'2024-03-01', tags:[], section:'', photo:null, consumed:[], purchaseDate:'', store:'' },
  { id:'s5', name:'Grande Cuvée',              producer:'Krug',              vintage:null, varietal:'Blend',              region:'Champagne', country:'France',  color:'sparkling', location:'Fridge · Shelf 1',          quantity:2,  price:210, drink_from:null,  drink_until:null, rating:5, notes:'For special occasions. Complex and toasty.',                   dateAdded:'2024-02-14', tags:[], section:'', photo:null, consumed:[], purchaseDate:'', store:'' },
  { id:'s6', name:'Brunello di Montalcino',    producer:'Biondi Santi',      vintage:2013, varietal:'Sangiovese',         region:'Tuscany',   country:'Italy',   color:'red',       location:'Rack B · Shelf 1 · Slot 3', quantity:2,  price:180, drink_from:2028, drink_until:2045, rating:5, notes:'Legendary vintage. Do not open before 2028.',                  dateAdded:'2023-06-18', tags:[], section:'', photo:null, consumed:[], purchaseDate:'', store:'' },
  { id:'s7', name:'Grüner Veltliner Smaragd', producer:'Franz Hirtzberger', vintage:2020, varietal:'Grüner Veltliner',  region:'Wachau',    country:'Austria', color:'white',     location:'Rack A · Shelf 2 · Slot 1', quantity:5,  price:45,  drink_from:2022, drink_until:2028, rating:4, notes:'White pepper, citrus, fennel.',                                 dateAdded:'2024-01-08', tags:[], section:'', photo:null, consumed:[], purchaseDate:'', store:'' },
  { id:'s8', name:'Côtes de Provence Rosé',   producer:'Domaine Ott',       vintage:2023, varietal:'Grenache / Cinsault',region:'Provence', country:'France',  color:'rosé',      location:'Fridge · Shelf 2',          quantity:8,  price:35,  drink_from:2023, drink_until:2025, rating:3, notes:'Delicate salmon. Summer wine.',                                  dateAdded:'2024-05-10', tags:[], section:'', photo:null, consumed:[], purchaseDate:'', store:'' },
];

const EMPTY_FORM = {
  name:'', producer:'', vintage:'', varietal:'', region:'', country:'',
  color:'red', location:'', quantity:1, price:'',
  drink_from:'', drink_until:'', rating:0, notes:'', wishlist:false,
  tags: [],
  section: '',
  photo: null,
  consumed: [],
  purchaseDate: '',
  store: '',
  slotId: null,
  dbMatchId: null,
  schemaVersion: 3,
};

const HASH_PLACEHOLDER = "PASTE_HASH_HERE";

// ── SVG icons ─────────────────────────────────────────────────────────────────
const ICONS = {
  home:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>',
  grid:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>',
  chart:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  plus:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
  search:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>',
  edit:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
  trash:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
  back:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>',
  pin:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
  upload:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
  lock:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>',
  logout:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
  wine:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 22h8M7 10h10M12 15v7M12 15a5 5 0 0 0 5-5c0-2-.5-4-2-8H9c-1.5 4-2 6-2 8a5 5 0 0 0 5 5z"/></svg>',
  cloud:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"/></svg>',
  listview: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>',
  gridview: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>',
  sortasc:  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l4-4 4 4M7 5v14M13 15l4 4 4-4M17 19V5"/></svg>',
  sortdesc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 15l4 4 4-4M7 19V5M13 9l4-4 4 4M17 5v14"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/></svg>',
  shield:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>',
  camera:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>',
  tag:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>',
  filter:   '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>',
  x:        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
  zap:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>',
  sun:      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>',
  moon:     '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>',
  clock:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>',
  check:    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
};

/** Render an inline SVG icon at a given pixel size. */
function ic(name, size) {
  size = size || 14;
  return '<span style="display:inline-flex;align-items:center;width:' + size + 'px;height:' + size + 'px;flex-shrink:0">' + (ICONS[name] || '') + '</span>';
}

// ── Toast notifications ───────────────────────────────────────────────────────
function toast(msg, type, undoFn) {
  type = type || 'ok';
  undoFn = undoFn || null;
  const wrap = document.getElementById('toast-wrap');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = 'toast toast-' + type;

  const msgSpan = document.createElement('span');
  msgSpan.textContent = msg;
  el.appendChild(msgSpan);

  let undoBtn = null;
  if (undoFn) {
    undoBtn = document.createElement('button');
    undoBtn.className = 'toast-undo';
    undoBtn.textContent = 'Undo';
    el.appendChild(undoBtn);
  }

  wrap.appendChild(el);

  const delay = undoFn ? 5000 : 2400;
  const timer = setTimeout(function() {
    el.style.animation = 'toastOut 0.2s ease forwards';
    setTimeout(function() { el.remove(); }, 200);
  }, delay);

  if (undoFn && undoBtn) {
    // Use addEventListener so the closure passed as undoFn is called directly,
    // preserving all captured variables (idx, deleted, w, prevQty, etc.).
    // Previously this used undoFn.toString() in an onclick attribute, which
    // serialises the function body and loses closure scope entirely.
    undoBtn.addEventListener('click', function() {
      clearTimeout(timer);
      undoFn();
      el.remove();
    });
  }
}

// ── String utilities ──────────────────────────────────────────────────────────
function esc(s) {
  return (s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function newId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function highlightMatch(text, query) {
  if (!query || !text) return esc(text || '');
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return esc(text);
  return esc(text.slice(0, idx)) + '<mark>' + esc(text.slice(idx, idx + query.length)) + '</mark>' + esc(text.slice(idx + query.length));
}

// ── Drink window ──────────────────────────────────────────────────────────────
function drinkStatus(w) {
  const yr = new Date().getUTCFullYear();
  const df = WT[w.color] ? WT[w.color].df : [3, 15];
  const from  = w.drink_from  || (w.vintage ? w.vintage + df[0] : null);
  const until = w.drink_until || (w.vintage ? w.vintage + df[1] : null);
  if (!from && !until) return 'none';
  if (from  && yr < from)  return 'aging';
  if (until && yr > until) return 'peak';
  return 'ready';
}

function drinkLabel(w) {
  return { aging:t('drink_aging'), ready:t('drink_ready'), peak:t('drink_peak'), none:'' }[drinkStatus(w)];
}

function drinkClass(w) {
  return { aging:'st-aging', ready:'st-ready', peak:'st-peak', none:'st-none' }[drinkStatus(w)];
}

// ── Collection statistics (cellar only — excludes wishlist wines) ──────────────
function totalBottles()  { return wines.filter(function(w) { return !w.wishlist; }).reduce(function(s, w) { return s + w.quantity; }, 0); }
function uniqueRegions() { return new Set(wines.filter(function(w) { return !w.wishlist; }).map(function(w) { return w.region; }).filter(Boolean)).size; }
function portfolioValue(){ return wines.filter(function(w) { return !w.wishlist; }).reduce(function(s, w) { return s + (w.price ? w.price * w.quantity : 0); }, 0); }
function wishlistCount() { return wines.filter(function(w) { return !!w.wishlist; }).length; }

function avgVintage() {
  const vs = wines.filter(function(w) { return !w.wishlist; }).map(function(w) { return w.vintage; }).filter(Boolean);
  return vs.length ? Math.round(vs.reduce(function(a, b) { return a + b; }, 0) / vs.length) : '—';
}

function colorCounts() {
  return wines.filter(function(w) { return !w.wishlist; }).reduce(function(acc, w) { acc[w.color] = (acc[w.color] || 0) + w.quantity; return acc; }, {});
}

// ── Cellar helper functions ───────────────────────────────────────────────────

function allSections() {
  return Array.from(new Set(wines.filter(function(w) { return !w.wishlist && w.section; }).map(function(w) { return w.section; }))).sort();
}

function allTags() {
  const tags = new Set();
  wines.forEach(function(w) { (w.tags || []).forEach(function(tag) { tags.add(tag); }); });
  return Array.from(tags).sort();
}

function allCountries() {
  return Array.from(new Set(wines.filter(function(w) { return !w.wishlist && w.country; }).map(function(w) { return w.country; }))).sort();
}

function allRegions() {
  return Array.from(new Set(wines.filter(function(w) { return !w.wishlist && w.region; }).map(function(w) { return w.region; }))).sort();
}

function allVarietals() {
  return Array.from(new Set(wines.filter(function(w) { return !w.wishlist && w.varietal; }).map(function(w) { return w.varietal; }))).sort();
}

// ── Photo compression ─────────────────────────────────────────────────────────
function compressPhoto(file) {
  return new Promise(function(resolve, reject) {
    if (!file || !file.type.startsWith('image/')) { reject(new Error('Not an image')); return; }
    if (file.size > 5 * 1024 * 1024) { reject(new Error('too_large')); return; }

    const MAX = 900;

    function drawAndResolve(src) {
      let w = src.width, h = src.height;
      if (w > MAX || h > MAX) {
        if (w > h) { h = Math.round(h * MAX / w); w = MAX; }
        else       { w = Math.round(w * MAX / h); h = MAX; }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      canvas.getContext('2d').drawImage(src, 0, 0, w, h);
      resolve(canvas.toDataURL('image/jpeg', 0.78));
    }

    // createImageBitmap with imageOrientation:'from-image' auto-applies EXIF
    // rotation, fixing portrait photos taken on Android appearing sideways.
    if (typeof createImageBitmap === 'function') {
      createImageBitmap(file, { imageOrientation: 'from-image', resizeQuality: 'medium' })
        .then(drawAndResolve)
        .catch(function() { loadViaImage(); });
    } else {
      loadViaImage();
    }

    function loadViaImage() {
      const reader = new FileReader();
      reader.onload = function(e) {
        const img = new Image();
        img.onload = function() { drawAndResolve(img); };
        img.onerror = reject;
        img.src = e.target.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    }
  });
}

// ── Filtered wines ────────────────────────────────────────────────────────────
function filteredWines() {
  const onWishlist = (typeof cellarTab !== 'undefined') && cellarTab === 'wishlist';
  let ws = wines.filter(function(w) { return !!w.wishlist === onWishlist; });
  if (search) {
    const q = search.toLowerCase();
    ws = ws.filter(function(w) {
      const haystack = [w.name, w.producer, w.region, w.varietal, w.country, w.location, w.notes, w.section,
        (w.tags || []).join(' ')].filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(q);
    });
  }
  if (filterColor !== 'all') ws = ws.filter(function(w) { return w.color === filterColor; });

  // Advanced filters
  const af = (typeof activeFilters !== 'undefined') ? activeFilters : {};
  if (af.status && af.status.length) ws = ws.filter(function(w) { return af.status.includes(drinkStatus(w)); });
  if (af.vintageMin) ws = ws.filter(function(w) { return w.vintage && w.vintage >= af.vintageMin; });
  if (af.vintageMax) ws = ws.filter(function(w) { return w.vintage && w.vintage <= af.vintageMax; });
  if (af.minRating) ws = ws.filter(function(w) { return (w.rating || 0) >= af.minRating; });
  if (af.countries && af.countries.length) ws = ws.filter(function(w) { return af.countries.includes(w.country); });
  if (af.tags && af.tags.length) ws = ws.filter(function(w) { return af.tags.every(function(tag) { return (w.tags || []).includes(tag); }); });
  if (af.section) ws = ws.filter(function(w) { return w.section === af.section; });

  ws.sort(function(a, b) {
    const av = a[sortBy] != null ? a[sortBy] : '';
    const bv = b[sortBy] != null ? b[sortBy] : '';
    const r = typeof av === 'number' ? av - bv : String(av).localeCompare(String(bv));
    return sortDir === 'asc' ? r : -r;
  });
  return ws;
}

// ── localStorage ──────────────────────────────────────────────────────────────
function saveLocal() {
  try {
    localStorage.setItem('cave_wines', JSON.stringify(wines));
    localStorage.setItem('cave_wines_savedAt', Date.now().toString());
  } catch(e) {
    // QuotaExceededError: localStorage is full. Warn but don't crash.
    console.error('Could not save wines to localStorage:', e);
    toast('Storage full — could not save. Free up space or export your data.', 'err');
  }
}

function loadLocal() {
  try { const d = localStorage.getItem('cave_wines'); return d ? JSON.parse(d) : null; }
  catch(e) { return null; }
}

function getLocalSavedAt() {
  try { const d = localStorage.getItem('cave_wines_savedAt'); return d ? +d : 0; }
  catch(e) { return 0; }
}

// ── Slot storage ───────────────────────────────────────────────────────────────
function saveSlots() {
  try {
    localStorage.setItem('cave_slots', JSON.stringify(typeof slots !== 'undefined' ? slots : []));
    localStorage.setItem('cave_slots_savedAt', Date.now().toString());
  } catch(e) {
    console.error('Could not save slots to localStorage:', e);
  }
}

function loadSlots() {
  try { const d = localStorage.getItem('cave_slots'); return d ? JSON.parse(d) : null; }
  catch(e) { return null; }
}

function getSlotsSavedAt() {
  try { const d = localStorage.getItem('cave_slots_savedAt'); return d ? +d : 0; }
  catch(e) { return 0; }
}

/**
 * Migrate a wine object to the current schema version.
 * Forward-only, idempotent, safe to call on already-migrated data.
 */
function migrateWine(w) {
  if (!w || typeof w !== 'object') return w;
  const currentVersion = 3;
  const version = w.schemaVersion || 0;
  if (version >= currentVersion) return w;

  // V1 → V2: ensure all V2 fields exist
  if (version < 1) {
    w.tags = w.tags || [];
    w.section = w.section || '';
    w.consumed = Array.isArray(w.consumed) ? w.consumed : [];
    w.purchaseDate = w.purchaseDate || '';
    w.store = w.store || '';
  }
  if (version < 2) {
    w.schemaVersion = 2;
  }
  if (version < 3) {
    w.dbMatchId = w.dbMatchId || null;
    w.schemaVersion = currentVersion;
  }
  return w;
}

/**
 * Validate a photo URL before injecting it into CSS background-image.
 * Only allows data:image/*, https://, and blob: URLs.
 */
function safePhotoUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (trimmed.startsWith('data:image/')) return trimmed;
  if (trimmed.startsWith('https://')) return trimmed;
  if (trimmed.startsWith('blob:')) return trimmed;
  return null;
}

/** Compute monthly consumption data for the last 12 months. */
function consumptionByMonth() {
  const months = [];
  const now = new Date();
  for (let i = 11; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    months.push({ label: d.toLocaleString('default', { month: 'short', year: '2-digit' }), year: d.getFullYear(), month: d.getMonth() });
  }
  const counts = months.map(m => {
    const count = wines.reduce((s, w) => s + (w.consumed || []).filter(c => {
      const cd = new Date(c.date);
      return cd.getFullYear() === m.year && cd.getMonth() === m.month;
    }).length, 0);
    return { label: m.label, count };
  });
  return counts;
}

/** Compute consumed wines by color. */
function consumedByColor() {
  return wines.reduce((acc, w) => {
    const consumed = (w.consumed || []).length;
    if (consumed) acc[w.color] = (acc[w.color] || 0) + consumed;
    return acc;
  }, {});
}

/** Compute monthly spend from purchaseDate and price. */
function spendByMonth() {
  const months = {};
  wines.forEach(w => {
    if (w.purchaseDate && w.price) {
      const d = new Date(w.purchaseDate);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      months[key] = (months[key] || 0) + (w.price * w.quantity);
    }
  });
  return Object.entries(months).sort((a, b) => a[0].localeCompare(b[0])).slice(-12);
}

/** Return the slot currently holding a given wine, or null. */
function slotForWine(wineId) {
  const sl = (typeof slots !== 'undefined') ? slots : [];
  return sl.find(function(s) { return s.wineId === wineId; }) || null;
}

