// ════════════════════════════════════════════════════════════════════════════
//  app.js — application state, actions, navigation, and initialisation
// ════════════════════════════════════════════════════════════════════════════

// ── Application state ─────────────────────────────────────────────────────────
let wines       = [];
let view        = 'dashboard';
let selectedId  = null;
let editId      = null;
let search      = '';
let filterColor = 'all';
let sortBy      = 'dateAdded';
let sortDir     = 'desc';
let viewMode    = 'grid';
let cellarTab   = 'cellar';   // 'cellar' | 'wishlist'
let appForm        = { ...EMPTY_FORM };

// V2 state
let activeFilters   = {};
let showFilterPanel = false;
let selectMode      = false;
let selectedIds     = new Set();
let detailTab       = 'info';
let quickAdd        = false;
let appTheme        = localStorage.getItem('cave_theme') || 'system';
let _systemThemeMq  = null; // matchMedia listener for prefers-color-scheme

// Slot state
let slots            = [];
let selectedSlot     = null;   // slot ID being viewed in slotlookup view
let pendingSlotLookup = null;  // slot ID from URL param, resolved after login
let rackBatchMode    = false;

// ── Persistence ───────────────────────────────────────────────────────────────
function saveWines() {
  scheduleSave(); // saveLocal() + debounced Firestore write (defined in sync.js)
}

// ── Navigation ────────────────────────────────────────────────────────────────
function _renderAndScroll() {
  render();
  document.getElementById('content').scrollTop = 0;
}

// ── URL Routing ───────────────────────────────────────────────────────────────
let _skipUrlSync = false;

function getPathFromState() {
  if (view === 'cellar') return cellarTab === 'wishlist' ? '/wishlist' : '/cellar';
  if (view === 'detail' && selectedId) return `/wine/${selectedId}`;
  if (view === 'form' && editId) return `/wine/${editId}/edit`;
  if (view === 'form' && !editId) return '/wine/new';
  if (view === 'stats') return '/stats';
  if (view === 'rack') return '/rack';
  if (view === 'settings') return '/settings';
  if (view === 'slotlookup' && selectedSlot) return `/slot/${selectedSlot}`;
  return '/';
}

function syncUrl() {
  if (_skipUrlSync) return;
  const path = getPathFromState();
  if (window.location.pathname !== path) {
    history.pushState({ view, selectedId, editId, selectedSlot, cellarTab }, '', path);
  }
}

function parsePath(path) {
  if (path === '/' || path === '/index.html') return { view: 'dashboard' };
  if (path === '/cellar') return { view: 'cellar', cellarTab: 'cellar' };
  if (path === '/wishlist') return { view: 'cellar', cellarTab: 'wishlist' };
  if (path === '/stats') return { view: 'stats' };
  if (path === '/rack') return { view: 'rack' };
  if (path === '/settings') return { view: 'settings' };
  if (path === '/wine/new') return { view: 'form', add: true };
  const detailMatch = path.match(/^\/wine\/([^/]+)$/);
  if (detailMatch) return { view: 'detail', id: detailMatch[1] };
  const editMatch = path.match(/^\/wine\/([^/]+)\/edit$/);
  if (editMatch) return { view: 'form', editId: editMatch[1] };
  const slotMatch = path.match(/^\/slot\/(.+)$/);
  if (slotMatch) return { view: 'slotlookup', slotId: slotMatch[1] };
  return { view: 'dashboard' };
}

function applyRoute(config) {
  _skipUrlSync = true;
  closeScanner();
  if (config.cellarTab) cellarTab = config.cellarTab;
  if (config.view === 'detail' && config.id) {
    selectedId = config.id;
    detailTab = 'info';
    view = 'detail';
  } else if (config.view === 'form' && config.editId) {
    const w = wines.find(x => x.id === config.editId);
    if (w) {
      const assignedSlot = slotForWine(w.id);
      appForm = { ...w, vintage: w.vintage ?? '', price: w.price ?? '', drink_from: w.drink_from ?? '', drink_until: w.drink_until ?? '', rating: w.rating ?? 0, wishlist: !!w.wishlist, tags: w.tags ? [...w.tags] : [], section: w.section || '', location: w.location || (assignedSlot ? assignedSlot.label : ''), photo: w.photo || null, purchaseDate: w.purchaseDate || '', store: w.store || '', slotId: assignedSlot ? assignedSlot.id : null };
      editId = config.editId;
      quickAdd = false;
      view = 'form';
    } else {
      view = 'cellar';
    }
  } else if (config.view === 'form' && config.add) {
    quickAdd = false;
    appForm = { ...EMPTY_FORM, wishlist: cellarTab === 'wishlist' };
    editId = null;
    view = 'form';
  } else if (config.view === 'slotlookup' && config.slotId) {
    selectedSlot = config.slotId;
    view = 'slotlookup';
  } else {
    if (config.view !== 'detail') selectedId = null;
    if (config.view !== 'form') editId = null;
    if (config.view !== 'slotlookup') selectedSlot = null;
    view = config.view;
  }
  _renderAndScroll();
  _skipUrlSync = false;
}

window.addEventListener('popstate', () => {
  applyRoute(parsePath(window.location.pathname));
});

function go(v) {
  closeScanner();
  if (v !== 'detail')      selectedId   = null;
  if (v !== 'form')        editId       = null;
  if (v !== 'slotlookup')  selectedSlot = null;
  view = v;
  _renderAndScroll();
  syncUrl();
}

function goSlot(slotId) {
  selectedSlot = slotId;
  view = 'slotlookup';
  _renderAndScroll();
  syncUrl();
}

function openDetail(id) {
  selectedId = id;
  detailTab = 'info';
  view = 'detail';
  // Lazy auto-match existing wines to the external DB
  const w = wines.find(x => x.id === id);
  if (w && !w.dbMatchId && typeof isWineDbReady === 'function' && isWineDbReady()) {
    const matchId = tryAutoMatchWine(w);
    if (matchId) {
      w.dbMatchId = matchId;
      saveWines();
    }
  }
  _renderAndScroll();
  syncUrl();
}

function startAdd(quick) {
  quickAdd = !!quick;
  appForm = { ...EMPTY_FORM, wishlist: cellarTab === 'wishlist' };
  editId = null;
  view   = 'form';
  render();
  syncUrl();
}

function startEdit(id) {
  const w = wines.find(x => x.id === id);
  if (!w) return;
  const assignedSlot = slotForWine(w.id);
  appForm = {
    ...w,
    vintage:    w.vintage    ?? '',
    price:      w.price      ?? '',
    drink_from: w.drink_from ?? '',
    drink_until:w.drink_until?? '',
    rating:     w.rating     ?? 0,
    wishlist:   !!w.wishlist,
    tags:       w.tags       ? [...w.tags] : [],
    section:    w.section    || '',
    location:   w.location   || (assignedSlot ? assignedSlot.label : ''),
    photo:      w.photo      || null,
    purchaseDate: w.purchaseDate || '',
    store:      w.store      || '',
    slotId:     assignedSlot ? assignedSlot.id : null,
  };
  editId = id;
  quickAdd = false;
  view   = 'form';
  render();
  syncUrl();
}

function cancelForm() {
  const dest = editId ? 'detail' : 'cellar';
  if (editId) selectedId = editId;
  go(dest);
}

// ── Wine CRUD actions ─────────────────────────────────────────────────────────
function submitForm() {
  if (!appForm.name.trim()) { toast(t('toast_name_required'), 'err'); return; }
  const w = {
    ...appForm,
    vintage:     appForm.vintage     ? +appForm.vintage     : null,
    price:       appForm.price       ? +appForm.price       : null,
    quantity:    Math.max(0, +appForm.quantity || 1),
    drink_from:  appForm.drink_from  ? +appForm.drink_from  : null,
    drink_until: appForm.drink_until ? +appForm.drink_until : null,
    rating:      +appForm.rating || 0,
    wishlist:    !!appForm.wishlist,
    tags:        appForm.tags || [],
    section:     appForm.section || '',
    photo:       appForm.photo || null,
    consumed:    appForm.consumed || [],
    purchaseDate:appForm.purchaseDate || '',
    store:       appForm.store || '',
  };
  if (editId) {
    const idx = wines.findIndex(x => x.id === editId);
    if (idx >= 0) {
      const existing = wines[idx];
      wines[idx] = { ...w, id: editId, consumed: existing.consumed || [], photo: w.photo !== undefined ? w.photo : existing.photo };
    }
    setWineSlot(editId, appForm.slotId || null);
    selectedId = editId; editId = null; view = 'detail';
    toast(t('toast_wine_updated'), 'ok');
  } else {
    w.id        = newId();
    w.dateAdded = new Date().toISOString().slice(0, 10);
    wines.push(w);
    if (appForm.slotId) setWineSlot(w.id, appForm.slotId);
    appForm = { ...EMPTY_FORM };
    cellarTab = w.wishlist ? 'wishlist' : 'cellar';
    view = 'cellar';
    toast(w.wishlist ? t('toast_wine_added_wl') : t('toast_wine_added'), 'ok');
  }
  saveWines();
  render();
  syncUrl();
}

// ── Wine database search handlers ─────────────────────────────────────────────
let _wineSearchDebounce = null;

// Close suggestions when clicking outside the search wrap
document.addEventListener('click', function(e) {
  const wrap = document.querySelector('.wine-search-wrap');
  if (wrap && !wrap.contains(e.target)) {
    const suggestions = document.getElementById('wine-suggestions');
    if (suggestions) suggestions.innerHTML = '';
  }
});

// Dismiss DB loading indicator on login
function _hideDbLoadingOnLogin() {
  const el = document.getElementById('db-loading-indicator');
  if (el) el.style.display = 'none';
}

function _handleWineSearch(query) {
  const suggestions = document.getElementById('wine-suggestions');
  if (!suggestions) return;

  if (_wineSearchDebounce) clearTimeout(_wineSearchDebounce);

  if (!query || query.trim().length < 2) {
    suggestions.innerHTML = '';
    return;
  }

  _wineSearchDebounce = setTimeout(() => {
    const results = searchWines(query.trim(), 8);
    if (!results.length) {
      suggestions.innerHTML = `<div class="ws-empty">${t('no_match_found') || 'No match found'}</div>`;
      return;
    }
    suggestions.innerHTML = results.map(r => {
      const w = r.wine;
      const stars = w.xRating ? ` ★ ${w.xRating.toFixed(1)}` : '';
      return `<button type="button" class="ws-item" data-wine-id="${w.id}">
        <div class="ws-name">${esc(w.name)}${w.vintage ? ' ' + w.vintage : ''}</div>
        <div class="ws-meta">${esc(w.producer)} · ${esc(w.region)}${stars}</div>
      </button>`;
    }).join('');

    suggestions.querySelectorAll('.ws-item').forEach(btn => {
      btn.addEventListener('click', function() {
        const id = +this.dataset.wineId;
        const wine = getWineById(id);
        if (!wine) return;
        _applyWineSuggestion(wine);
        suggestions.innerHTML = '';
        const inp = document.getElementById('wine-db-search');
        if (inp) inp.value = '';
      });
    });
  }, 150);
}

function _applyWineSuggestion(wine) {
  appForm.name = wine.name || '';
  appForm.producer = wine.producer || '';
  appForm.region = wine.region || '';
  appForm.country = wine.country || '';
  if (wine.color && WT[wine.color]) appForm.color = wine.color;
  appForm.dbMatchId = wine.id || null;
  appForm.xRating = wine.xRating || null;
  render();
  toast(t('wine_filled_from_db') || 'Wine details filled from database', 'ok');
}

function adjustQty(id, delta) {
  const w = wines.find(x => x.id === id);
  if (!w) return;
  w.quantity = Math.max(0, w.quantity + delta);
  saveWines();
  const el1 = document.getElementById('qty-val'); if (el1) el1.textContent = w.quantity;
  const el2 = document.getElementById('det-qty'); if (el2) el2.textContent = w.quantity;
  document.getElementById('sb-total').textContent = totalBottles();
}

function consumeBottle(id, tastingData) {
  const w = wines.find(x => x.id === id);
  if (!w || w.quantity <= 0) return;
  const prevQty = w.quantity;
  const prevConsumed = [...(w.consumed || [])];
  w.quantity--;
  if (!w.consumed) w.consumed = [];
  const entry = {
    date: new Date().toISOString().slice(0,10),
    note: (tastingData && tastingData.note) || '',
    occasion: (tastingData && tastingData.occasion) || '',
    pairedWith: (tastingData && tastingData.pairedWith) || '',
    appearance: (tastingData && tastingData.appearance) || '',
    nose: (tastingData && tastingData.nose) || '',
    palate: (tastingData && tastingData.palate) || '',
    finish: (tastingData && tastingData.finish) || '',
    score: (tastingData && tastingData.score != null) ? +tastingData.score : null,
  };
  w.consumed.push(entry);
  saveWines();
  toast(t('toast_consumed', { name: w.name }), 'ok', function() {
    w.quantity = prevQty;
    w.consumed = prevConsumed;
    saveWines();
    if (view === 'detail') renderContent();
    else renderSidebar();
  });
  if (view === 'detail') renderContent();
  else renderSidebar();
}

function acquireWine(id) {
  const w = wines.find(x => x.id === id);
  if (!w || !w.wishlist) return;
  w.wishlist = false;
  w.quantity = Math.max(1, w.quantity);
  saveWines();
  toast(t('toast_wine_acquired', { name: w.name }), 'ok');
  cellarTab = 'cellar';
  render(); // re-render header + content since wine status changed
}

function confirmDelete(id) {
  const w = wines.find(x => x.id === id);
  if (!w) return;
  const deleted = { ...w };
  const idx = wines.findIndex(x => x.id === id);
  // Unassign from any slot
  setWineSlot(id, null);
  wines = wines.filter(x => x.id !== id);
  saveWines();
  go('cellar');
  toast(t('toast_wine_removed'), 'ok', function() {
    wines.splice(idx, 0, deleted);
    saveWines();
    openDetail(deleted.id);
  });
}

function setFormType(isWishlist) {
  appForm.wishlist = isWishlist;
  render();
}

function setRating(n) {
  appForm.rating = appForm.rating === n ? 0 : n;
  document.querySelectorAll('.sri').forEach((el, i) => el.classList.toggle('on', i < appForm.rating));
  const lbl = document.getElementById('rating-label');
  if (lbl) lbl.textContent = appForm.rating
    ? (appForm.rating === 1 ? t('stars', { n:1 }) : t('stars_pl', { n:appForm.rating }))
    : t('not_rated');
}

// ── Theme ─────────────────────────────────────────────────────────────────────
function getEffectiveTheme() {
  if (appTheme === 'system') {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  return appTheme === 'light' ? 'light' : 'dark';
}

function applyTheme() {
  const effective = getEffectiveTheme();
  document.documentElement.setAttribute('data-theme', effective);
  localStorage.setItem('cave_theme', appTheme);
  render();
}

function setTheme(mode) {
  appTheme = mode;
  if (_systemThemeMq) {
    _systemThemeMq.removeEventListener('change', applyTheme);
    _systemThemeMq = null;
  }
  if (appTheme === 'system' && window.matchMedia) {
    _systemThemeMq = window.matchMedia('(prefers-color-scheme: light)');
    _systemThemeMq.addEventListener('change', applyTheme);
  }
  applyTheme();
}

function cycleTheme() {
  const modes = ['dark', 'light', 'system'];
  const idx = modes.indexOf(appTheme);
  setTheme(modes[(idx + 1) % modes.length]);
}

// ── Detail tabs ───────────────────────────────────────────────────────────────
function setDetailTab(tab) {
  detailTab = tab;
  renderContent();
}

// ── Advanced filters ──────────────────────────────────────────────────────────
function countActiveFilters() {
  let n = 0;
  if (filterColor !== 'all') n++;
  if (activeFilters.status && activeFilters.status.length) n++;
  if (activeFilters.vintageMin || activeFilters.vintageMax) n++;
  if (activeFilters.minRating) n++;
  if (activeFilters.countries && activeFilters.countries.length) n++;
  if (activeFilters.tags && activeFilters.tags.length) n++;
  if (activeFilters.section) n++;
  return n;
}

function clearActiveFilters() {
  activeFilters = {};
  showFilterPanel = false;
  renderContent();
}

function _toggleFilterArray(key, value) {
  if (!activeFilters[key]) activeFilters[key] = [];
  const idx = activeFilters[key].indexOf(value);
  if (idx >= 0) activeFilters[key].splice(idx, 1);
  else activeFilters[key].push(value);
  renderContent();
}

function toggleFilterStatus(s)  { _toggleFilterArray('status',    s); }
function toggleFilterCountry(c) { _toggleFilterArray('countries', c); }
function toggleFilterTag(tag)   { _toggleFilterArray('tags',      tag); }

function setFilterSection(s) {
  activeFilters.section = activeFilters.section === s ? '' : s;
  renderContent();
}

function setFilterRating(n) {
  activeFilters.minRating = activeFilters.minRating === n ? 0 : n;
  renderContent();
}

function setVintageRange(min, max) {
  activeFilters.vintageMin = min ? +min : null;
  activeFilters.vintageMax = max ? +max : null;
  renderContent();
}

// ── Batch select ──────────────────────────────────────────────────────────────
function toggleSelectMode() {
  selectMode = !selectMode;
  selectedIds.clear();
  renderContent();
}

function toggleSelectId(id) {
  if (selectedIds.has(id)) selectedIds.delete(id);
  else selectedIds.add(id);
  renderContent();
}

function selectAll() {
  filteredWines().forEach(w => selectedIds.add(w.id));
  renderContent();
}

function deleteSelected() {
  if (!selectedIds.size) return;
  const confirmMsg = selectedIds.size === 1
    ? t('confirm_delete_selected', { n: selectedIds.size })
    : t('confirm_delete_selected_pl', { n: selectedIds.size });
  if (!confirm(confirmMsg)) return;
  selectedIds.forEach(id => setWineSlot(id, null));
  wines = wines.filter(w => !selectedIds.has(w.id));
  selectedIds.clear();
  selectMode = false;
  saveWines();
  toast(t('toast_wine_removed'), 'ok');
  renderContent();
}

function moveSelectedToWishlist() {
  selectedIds.forEach(id => {
    const w = wines.find(x => x.id === id);
    if (w) w.wishlist = true;
  });
  selectedIds.clear();
  selectMode = false;
  saveWines();
  renderContent();
}

function startQuickAdd() { startAdd(true); }

// ── Shared helpers ────────────────────────────────────────────────────────────

// Android WebView silently drops the change event for inputs not in the DOM.
function _createHiddenInput(accept) {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = accept;
  inp.style.cssText = 'position:fixed;top:-200px;left:-200px;opacity:0;pointer-events:none;';
  document.body.appendChild(inp);
  return inp;
}

function _downloadBlob(blob, filename) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  // Revoke after a tick — the browser queues the download synchronously on
  // click(), so revoking immediately after is safe and avoids a memory leak.
  setTimeout(() => URL.revokeObjectURL(a.href), 0);
}

// ── Photo handling ────────────────────────────────────────────────────────────
function pickPhoto(id) {
  const inp = _createHiddenInput('image/*');
  inp.setAttribute('capture', 'environment');

  inp.onchange = async e => {
    document.body.removeChild(inp);
    const file = e.target.files[0];
    if (!file) return;
    try {
      const b64 = await compressPhoto(file);
      const w = wines.find(x => x.id === id);
      if (w) {
        w.photo = b64;
        saveWines();
        toast(t('toast_photo_added'), 'ok');
        renderContent();
      }
    } catch(err) {
      if (err.message === 'too_large') toast(t('toast_photo_too_large', { name: file.name }), 'err');
      else toast(t('toast_photo_error'), 'err');
    }
  };
  inp.click();
}

function removePhoto(id) {
  const w = wines.find(x => x.id === id);
  if (!w) return;
  w.photo = null;
  saveWines();
  toast(t('toast_photo_removed'), 'ok');
  renderContent();
}

function addConsumeNote(id, date, note) {
  const w = wines.find(x => x.id === id);
  if (!w) return;
  if (!w.consumed) w.consumed = [];
  const entry = w.consumed.find(e => e.date === date);
  if (entry) entry.note = note;
  saveWines();
}

function updateConsumeEntry(id, idx, data) {
  const w = wines.find(x => x.id === id);
  if (!w || !w.consumed || !w.consumed[idx]) return;
  const entry = w.consumed[idx];
  if (data.note !== undefined) entry.note = data.note;
  if (data.occasion !== undefined) entry.occasion = data.occasion;
  if (data.pairedWith !== undefined) entry.pairedWith = data.pairedWith;
  if (data.appearance !== undefined) entry.appearance = data.appearance;
  if (data.nose !== undefined) entry.nose = data.nose;
  if (data.palate !== undefined) entry.palate = data.palate;
  if (data.finish !== undefined) entry.finish = data.finish;
  if (data.score !== undefined) entry.score = data.score != null && data.score !== '' ? +data.score : null;
  saveWines();
  renderContent();
}

function deleteConsumeEntry(id, idx) {
  const w = wines.find(x => x.id === id);
  if (!w || !w.consumed) return;
  w.consumed.splice(idx, 1);
  w.quantity = Math.max(0, (w.quantity || 0) + 1);
  saveWines();
  renderContent();
}

function addTagToForm(tag) {
  tag = tag.trim();
  if (!tag) return;
  if (!appForm.tags) appForm.tags = [];
  if (!appForm.tags.includes(tag)) appForm.tags.push(tag);
  renderContent();
}

function removeTagFromForm(tag) {
  if (!appForm.tags) return;
  appForm.tags = appForm.tags.filter(existing => existing !== tag);
  renderContent();
}

// ── Slot / Rack tag management ────────────────────────────────────────────────

function createSlot(label) {
  label = (label || '').trim();
  if (!label) { toast(t('slot_label_required'), 'err'); return; }
  const s = { id: 'slot_' + newId(), label: label, wineId: null };
  slots.push(s);
  scheduleSaveSlots();
  renderContent();
  toast(t('slot_created', { label }), 'ok');
}

function toggleRackBatchMode() {
  rackBatchMode = !rackBatchMode;
  renderContent();
}

function createSlotsFromText() {
  const ta = document.getElementById('batch-slot-inp');
  if (!ta) return;
  const labels = ta.value.split('\n').map(l => l.trim()).filter(l => l);
  if (!labels.length) { toast(t('slots_no_labels'), 'err'); return; }
  labels.forEach(label => {
    slots.push({ id: 'slot_' + newId(), label, wineId: null });
  });
  scheduleSaveSlots();
  rackBatchMode = false;
  renderContent();
  const slotsMsg = labels.length === 1
    ? t('slots_created', { n: labels.length })
    : t('slots_created_pl', { n: labels.length });
  toast(slotsMsg, 'ok');
}

function deleteSlot(id) {
  const s = slots.find(x => x.id === id);
  if (!s) return;
  // Unassign wine if present
  if (s.wineId) setWineSlot(s.wineId, null);
  slots = slots.filter(x => x.id !== id);
  scheduleSaveSlots();
  renderContent();
}

function renameSlot(id, label) {
  const s = slots.find(x => x.id === id);
  if (s && label.trim()) { s.label = label.trim(); scheduleSaveSlots(); }
}

/**
 * Assign wineId to slotId, removing any old associations.
 * Pass wineId=null or slotId=null to unassign.
 */
function setWineSlot(wineId, slotId) {
  // Remove wine from any slot it currently occupies
  if (wineId) slots.forEach(s => { if (s.wineId === wineId) s.wineId = null; });
  // Assign to new slot
  if (slotId && wineId) {
    const slot = slots.find(s => s.id === slotId);
    if (slot) slot.wineId = wineId;
  }
  scheduleSaveSlots();
}

function unassignSlot(slotId) {
  const s = slots.find(x => x.id === slotId);
  if (s) { s.wineId = null; scheduleSaveSlots(); renderContent(); }
}

function assignSlotFromAdmin(wineId, slotId) {
  setWineSlot(wineId, slotId);
  renderContent();
}

// ── Import / Export ───────────────────────────────────────────────────────────
function exportData() {
  const blob = new Blob([JSON.stringify({ version:1, exported:new Date().toISOString(), wines }, null, 2)], { type:'application/json' });
  _downloadBlob(blob, APP.name.toLowerCase().replace(/\s/g,'-') + '-' + new Date().toISOString().slice(0,10) + '.json');
  toast(t('toast_exported'), 'ok');
}

function importData() {
  const inp = _createHiddenInput('.json');
  inp.onchange = e => {
    document.body.removeChild(inp);
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const data     = JSON.parse(ev.target.result);
        const imported = data.wines || data;
        if (!Array.isArray(imported)) throw new Error('Not an array');
        const key = w => `${(w.name||'').toLowerCase()}|${(w.producer||'').toLowerCase()}|${w.vintage||''}`;
        const existingKeys = new Set(wines.map(key));
        const existingIds  = new Set(wines.map(w => w.id));
        const newWines = [], skipped = [];
        imported.forEach(w => {
          if (typeof w !== 'object' || w === null) { skipped.push(w); return; }
          if (typeof w.name !== 'string' || !w.name.trim()) { skipped.push(w); return; }
          if (w.photo != null && !safePhotoUrl(w.photo)) { delete w.photo; }
          if (existingIds.has(w.id) || existingKeys.has(key(w))) skipped.push(w);
          else newWines.push(w);
        });
        wines = [...wines, ...newWines];
        saveWines();
        const msg = skipped.length
          ? t('toast_imported', { n: newWines.length }) + ` (${skipped.length} duplicate${skipped.length > 1 ? 's' : ''} skipped)`
          : t('toast_imported', { n: newWines.length });
        toast(msg, 'ok');
        render();
      } catch { toast(t('toast_invalid_file'), 'err'); }
    };
    reader.readAsText(file);
  };
  inp.click();
}

function exportCSV() {
  const headers = ['name','producer','vintage','varietal','region','country','color','location','quantity','price','drink_from','drink_until','rating','notes','wishlist','dateAdded'];
  const rows    = wines.map(w => headers.map(h => {
    const v = w[h] ?? '';
    // Always quote strings so commas, newlines, and embedded quotes are all
    // handled correctly (RFC 4180). Escape internal double-quotes by doubling.
    if (typeof v !== 'string') return v;
    return '"' + v.replace(/"/g, '""') + '"';
  }).join(','));
  const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type:'text/csv' });
  _downloadBlob(blob, APP.name.toLowerCase().replace(/\s/g,'-') + '-' + new Date().toISOString().slice(0,10) + '.csv');
  toast(t('toast_csv_exported'), 'ok');
}

function resetData() {
  if (!confirm(t('confirm_reset'))) return;
  wines = [];
  saveWines();
  toast(t('toast_cleared'), 'ok');
  render();
}

// ── Keyboard shortcuts ────────────────────────────────────────────────────────
let _shortcutsOverlay = false;

function showShortcutsOverlay() {
  _shortcutsOverlay = true;
  render();
}

function hideShortcutsOverlay() {
  _shortcutsOverlay = false;
  render();
}

document.addEventListener('keydown', e => {
  if (!isLoggedIn()) return;
  const inInput = ['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName);

  if (_shortcutsOverlay && e.key === 'Escape') {
    hideShortcutsOverlay();
    return;
  }

  if (e.key === 'Escape') {
    if (showFilterPanel) { showFilterPanel = false; renderContent(); return; }
    if (selectMode)      { selectMode = false; selectedIds.clear(); renderContent(); return; }
    if (view === 'form')   cancelForm();
    else if (view === 'detail') go('cellar');
  }
  if ((e.metaKey || e.ctrlKey) && e.key === 'n' && view !== 'form') {
    e.preventDefault(); startAdd();
  }
  if ((e.metaKey || e.ctrlKey) && e.key === 'f' && view === 'cellar') {
    e.preventDefault(); document.querySelector('.search-inp')?.focus();
  }
  if (!inInput && !e.metaKey && !e.ctrlKey) {
    if (e.key === 'd') go('dashboard');
    if (e.key === 'c') go('cellar');
    if (e.key === 's') go('stats');
    if (e.key === 'n' && view !== 'form') startAdd();
    if (e.key === '?' && !_shortcutsOverlay) { e.preventDefault(); showShortcutsOverlay(); return; }

    if (view === 'cellar') {
      const fw = filteredWines();
      const focused = document.querySelector('.wc:focus, .wl-row:focus');
      if (e.key === 'ArrowDown' && fw.length) {
        e.preventDefault();
        if (!focused) { document.querySelector('.wc, .wl-row')?.focus(); }
        else {
          const all = Array.from(document.querySelectorAll('.wc, .wl-row'));
          const idx = all.indexOf(focused);
          if (idx >= 0 && idx < all.length - 1) all[idx + 1].focus();
        }
      }
      if (e.key === 'ArrowUp' && fw.length) {
        e.preventDefault();
        const all = Array.from(document.querySelectorAll('.wc, .wl-row'));
        const idx = all.indexOf(focused);
        if (idx > 0) all[idx - 1].focus();
      }
      if (e.key === 'Enter' && focused) {
        e.preventDefault();
        focused.click();
      }
    }

    if (view === 'detail') {
      if (e.key === 'e') { e.preventDefault(); startEdit(selectedId); }
      if (e.key >= '1' && e.key <= '5') {
        const w = wines.find(x => x.id === selectedId);
        if (w) { w.rating = +e.key; saveWines(); renderContent(); }
      }
    }
  }
});

// ── Mobile swipe gestures (detail view) ───────────────────────────────────────
(function initSwipe() {
  let startX = 0, startY = 0, startTime = 0;
  const SWIPE_THRESHOLD = 60;
  const TIME_THRESHOLD = 400;

  document.addEventListener('touchstart', e => {
    if (view !== 'detail') return;
    const t = e.changedTouches[0];
    startX = t.screenX;
    startY = t.screenY;
    startTime = Date.now();
  }, { passive: true });

  document.addEventListener('touchend', e => {
    if (view !== 'detail') return;
    const t = e.changedTouches[0];
    const dx = t.screenX - startX;
    const dy = t.screenY - startY;
    const dt = Date.now() - startTime;
    if (dt > TIME_THRESHOLD) return;

    const fw = filteredWines();
    const currentIdx = fw.findIndex(w => w.id === selectedId);

    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > SWIPE_THRESHOLD) {
      // Horizontal swipe
      if (dx < 0 && currentIdx < fw.length - 1) {
        // Swipe left → next
        openDetail(fw[currentIdx + 1].id);
      } else if (dx > 0 && currentIdx > 0) {
        // Swipe right → previous
        openDetail(fw[currentIdx - 1].id);
      }
    } else if (Math.abs(dy) > Math.abs(dx) && dy > SWIPE_THRESHOLD + 20) {
      // Swipe down → close detail
      go('cellar');
    }
  }, { passive: true });
})();

// ── QR Scanner ───────────────────────────────────────────────────────────────
let _scanStream   = null;
let _scanAnimId   = null;
let _scanCooldown = false;
let _scanHintTimer = null;
let _scanRetuneTimer = null;
let _scanBarcodeDetector = null;
let _scanActiveCameraId = null;
let _scanSessionToken = 0;
let _scanAllCameras  = [];   // [{deviceId, label}] back-cameras discovered after first open
let _scanCameraIdx   = 0;   // index into _scanAllCameras currently in use
let _scanSwitching   = false; // true while an in-place camera swap is in progress
let _scanMode = 'qr';          // 'qr' | 'label' — controls UI and decoding behaviour

const SCAN_HINT_DEFAULT       = 'Point at a rack QR tag';
const SCAN_DECODE_INTERVAL_MS = 90;
const SCAN_MAX_FRAME_DIM      = 900;
const SCAN_ROI_RATIO          = 0.62;
const SCAN_CAMERA_OPEN_TIMEOUT_MS = 12000; // Android camera init can be slow
const SCAN_METADATA_TIMEOUT_MS = 8000;     // ditto for metadata
const SCAN_FRAME_TIMEOUT_MS = 8000;        // ditto for first frame
const SCAN_BARCODE_PASS_EVERY = 2;
const SCAN_BARCODE_CANVAS_PASS_EVERY = 6;
const SCAN_JSQR_FULL_PASS_EVERY = 4;
const SCAN_JSQR_FALLBACK_SOURCES = [
  'https://unpkg.com/jsqr@1.4.0/dist/jsQR.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jsqr/1.4.0/jsQR.min.js',
];

function _scanVideoConstraints(deviceId) {
  // 1280×720 is widely supported and starts faster than 1920×1080 on Android.
  // focusMode ideal:'continuous' requests continuous AF from stream-open time,
  // which is more reliable than applying it post-stream via applyConstraints.
  // zoom ideal:1 asks for 1× magnification so Android picks the main lens
  // instead of a telephoto lens (e.g. the 3× camera on multi-camera phones).
  // All constraints use ideal (not exact) so the call never fails if the
  // device or browser doesn't recognise a particular constraint.
  const video = {
    width:     { ideal: 1280 },
    height:    { ideal: 720  },
    focusMode: { ideal: 'continuous' },
    zoom:      { ideal: 1 },
  };
  if (deviceId) video.deviceId = { exact: deviceId };
  else video.facingMode = { ideal: 'environment' };
  return { video, audio: false };
}


function _stopStream(stream) {
  if (!stream) return;
  stream.getTracks().forEach(function(t) { t.stop(); });
}

function _withTimeout(promise, ms, code) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      const err = new Error(code); err.name = 'TimeoutError'; reject(err);
    }, ms);
    promise.then(v => { clearTimeout(timer); resolve(v); })
           .catch(e => { clearTimeout(timer); reject(e); });
  });
}

function _getUserMediaWithTimeout(constraints, timeoutMs) {
  return _withTimeout(
    navigator.mediaDevices.getUserMedia(constraints),
    timeoutMs,
    'camera_timeout'
  );
}

function _applyScanTrackTuning(track) {
  if (!track || !track.applyConstraints) return;
  // Only apply continuous autofocus — it is essential for a live scanner.
  //
  // Intentionally omitted:
  //  • zoom: the zoom constraint (even at min/1x) can trigger an Android
  //    Camera2 session reconfiguration that resets focus mode, leaving the
  //    camera blurry. Default zoom from getUserMedia is already 1x.
  //  • single-shot: focuses once then stops. Any camera/QR movement after
  //    that single lock causes permanent blur — worse than no constraint.
  const caps = track.getCapabilities ? track.getCapabilities() : {};
  const focusModes = Array.isArray(caps.focusMode) ? caps.focusMode : [];
  if (!focusModes.includes('continuous')) return;
  track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(err => {
    console.warn('Scanner focus mode could not be applied:', err);
  });
}

function _scheduleTrackRetune(track) {
  if (_scanRetuneTimer) { clearTimeout(_scanRetuneTimer); _scanRetuneTimer = null; }
  _scanRetuneTimer = setTimeout(function() {
    _scanRetuneTimer = null;
    if (!_scanStream || !track || track.readyState !== 'live') return;
    _applyScanTrackTuning(track);
  }, 900);
}

function _setScannerHint(text, kind) {
  const hint = document.getElementById('scanner-hint');
  if (!hint) return;
  hint.textContent = text;
  hint.className = kind ? 'scanner-hint scanner-hint-' + kind : 'scanner-hint';
}

function _resetScannerHint() {
  _setScannerHint(SCAN_HINT_DEFAULT);
}

function _withScanCooldown(text, kind, delay) {
  if (_scanHintTimer) { clearTimeout(_scanHintTimer); _scanHintTimer = null; }
  _scanCooldown = true;
  _setScannerHint(text, kind);
  _scanHintTimer = setTimeout(function() {
    _scanHintTimer = null;
    _scanCooldown = false;
    _resetScannerHint();
  }, delay);
}

async function _ensureVideoReady(video) {
  if (video.videoWidth > 0 && video.videoHeight > 0 && video.readyState >= video.HAVE_METADATA) return;
  await _withTimeout(
    new Promise(function(resolve, reject) {
      function cleanup() {
        video.removeEventListener('loadedmetadata', onMeta);
        video.removeEventListener('error', onErr);
      }
      function onMeta() {
        cleanup();
        resolve();
      }
      function onErr() {
        cleanup();
        reject(new Error('video_error'));
      }
      video.addEventListener('loadedmetadata', onMeta);
      video.addEventListener('error', onErr);
    }),
    SCAN_METADATA_TIMEOUT_MS,
    'metadata_timeout'
  );
}

async function _ensureVideoFrames(video) {
  const hasFrameNow = video.videoWidth > 0
    && video.videoHeight > 0
    && video.readyState >= video.HAVE_CURRENT_DATA;
  if (hasFrameNow) return;

  await _withTimeout(
    new Promise(function(resolve, reject) {
      let settled = false;
      let intervalId = null;
      let frameCbId = null;

      function cleanup() {
        video.removeEventListener('loadeddata', onFrameLikeEvent);
        video.removeEventListener('playing', onFrameLikeEvent);
        video.removeEventListener('timeupdate', onFrameLikeEvent);
        video.removeEventListener('error', onError);
        if (intervalId) clearInterval(intervalId);
        if (frameCbId != null && typeof video.cancelVideoFrameCallback === 'function') {
          video.cancelVideoFrameCallback(frameCbId);
        }
      }

      function done(fn, value) {
        if (settled) return;
        settled = true;
        cleanup();
        fn(value);
      }

      function onFrameLikeEvent() {
        if (video.videoWidth > 0 && video.videoHeight > 0 && video.readyState >= video.HAVE_CURRENT_DATA) {
          done(resolve);
        }
      }

      function onError() {
        done(reject, new Error('video_error'));
      }

      video.addEventListener('loadeddata', onFrameLikeEvent);
      video.addEventListener('playing', onFrameLikeEvent);
      video.addEventListener('timeupdate', onFrameLikeEvent);
      video.addEventListener('error', onError);

      if (typeof video.requestVideoFrameCallback === 'function') {
        frameCbId = video.requestVideoFrameCallback(function() { done(resolve); });
      }

      intervalId = setInterval(onFrameLikeEvent, 120);
      onFrameLikeEvent();
    }),
    SCAN_FRAME_TIMEOUT_MS,
    'frame_timeout'
  );
}

function _loadScript(src) {
  return new Promise(function(resolve, reject) {
    const existing = Array.from(document.scripts).find(function(s) { return s.src === src; });
    if (existing) {
      if (existing.dataset.loaded === '1' || typeof jsQR === 'function') { resolve(); return; }
      existing.addEventListener('load', function() { existing.dataset.loaded = '1'; resolve(); }, { once: true });
      existing.addEventListener('error', reject, { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = function() {
      script.dataset.loaded = '1';
      resolve();
    };
    script.onerror = reject;
    document.head.appendChild(script);
  });
}

async function _ensureScanDecoders() {
  if (!_scanBarcodeDetector && typeof BarcodeDetector === 'function') {
    try {
      if (BarcodeDetector.getSupportedFormats) {
        const formats = await BarcodeDetector.getSupportedFormats();
        if (formats.includes('qr_code')) _scanBarcodeDetector = new BarcodeDetector({ formats: ['qr_code'] });
      } else {
        _scanBarcodeDetector = new BarcodeDetector({ formats: ['qr_code'] });
      }
    } catch (err) {
      console.warn('BarcodeDetector unavailable for QR:', err);
      _scanBarcodeDetector = null;
    }
  }

  if (typeof jsQR === 'function') return true;
  for (const src of SCAN_JSQR_FALLBACK_SOURCES) {
    try {
      await _loadScript(src);
      if (typeof jsQR === 'function') break;
    } catch (err) {
      console.warn('Failed to load jsQR fallback from', src, err);
    }
  }

  return !!_scanBarcodeDetector || typeof jsQR === 'function';
}

function _syncScanCanvasSize(video, canvas) {
  const srcW = video.videoWidth || 0;
  const srcH = video.videoHeight || 0;
  if (!srcW || !srcH) return false;
  const scale = Math.min(1, SCAN_MAX_FRAME_DIM / Math.max(srcW, srcH));
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));
  if (canvas.width === targetW && canvas.height === targetH) return true;
  canvas.width = targetW;
  canvas.height = targetH;
  return true;
}

// clearOnError: true when decoding from the video element directly — a failure
// there means the detector is broken and we should fall back to jsQR entirely.
async function _decodeWithBarcodeDetector(source, clearOnError) {
  if (!_scanBarcodeDetector) return null;
  try {
    const found = await _scanBarcodeDetector.detect(source);
    if (found && found.length && found[0].rawValue) return String(found[0].rawValue).trim();
  } catch (err) {
    console.warn('BarcodeDetector decode failed:', err);
    if (clearOnError) _scanBarcodeDetector = null;
  }
  return null;
}

function _decodeWithJsQr(video, canvas, ctx, runFullPass) {
  if (typeof jsQR !== 'function') return null;

  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  const roiSize = Math.max(100, Math.floor(Math.min(canvas.width, canvas.height) * SCAN_ROI_RATIO));
  const rx = Math.floor((canvas.width - roiSize) / 2);
  const ry = Math.floor((canvas.height - roiSize) / 2);
  const roi = ctx.getImageData(rx, ry, roiSize, roiSize);
  let code = jsQR(roi.data, roi.width, roi.height, { inversionAttempts: 'attemptBoth' });
  if (code && code.data) return String(code.data).trim();

  if (!runFullPass) return null;
  const full = ctx.getImageData(0, 0, canvas.width, canvas.height);
  code = jsQR(full.data, full.width, full.height, { inversionAttempts: 'attemptBoth' });
  return code && code.data ? String(code.data).trim() : null;
}

// ── Camera enumeration & switching ───────────────────────────────────────────

// Returns true if a video track looks like a telephoto lens.
// We check zoom.min > 1.5 as a heuristic: physical cameras exposed as separate
// MediaStreamTracks each have their own zoom range starting at 1× for the
// main/ultrawide lens but starting at 2×–3× for a dedicated telephoto.
function _isLikelyTelephoto(track) {
  if (!track || !track.getCapabilities) return false;
  const caps = track.getCapabilities();
  return caps.zoom && typeof caps.zoom.min === 'number' && caps.zoom.min > 1.5;
}

// Enumerate back-facing cameras and cache them in _scanAllCameras.
// Must be called after permission has been granted (labels are empty otherwise).
async function _discoverCameras() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.enumerateDevices) return;
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    // Exclude front-facing cameras. Android uses both "facing front" and
    // "facing user" depending on OEM; also catch selfie/front keywords.
    const FRONT = ['facing front', 'facing user', 'user-facing', 'front camera', 'selfie', 'front-facing'];
    const back = devices.filter(function(d) {
      if (d.kind !== 'videoinput') return false;
      const lbl = (d.label || '').toLowerCase();
      return !FRONT.some(function(p) { return lbl.includes(p); });
    });
    if (back.length > 0) {
      _scanAllCameras = back.map(function(d) { return { deviceId: d.deviceId, label: d.label }; });
    }
  } catch (err) {
    console.warn('Camera enumeration failed:', err);
  }
}

// Show or hide the camera-select button.
function _updateScanCamBtn() {
  const btn = document.getElementById('scanner-cam-btn');
  if (!btn) return;
  btn.style.display = _scanAllCameras.length > 1 ? '' : 'none';
}

// Human-readable label for a camera entry.
function _camLabel(cam, i) {
  const lbl = (cam.label || '').toLowerCase().trim();
  if (!lbl) return 'Camera ' + (i + 1);
  if (lbl.includes('ultra') || lbl.includes('wide')) return 'Ultrawide';
  if (lbl.includes('tele') || lbl.includes('zoom')) return 'Telephoto';
  if (lbl.includes('macro')) return 'Macro';
  // Android: "0, facing back" / "camera2 0, facing back" — use the first number as ID
  const m = lbl.match(/\b(\d+)\b/);
  if (m) return 'Camera ' + (parseInt(m[1], 10) + 1);
  return 'Camera ' + (i + 1);
}

// Open the camera-picker sheet.
function openCamPicker() {
  const sheet = document.getElementById('scanner-cam-sheet');
  const list  = document.getElementById('scanner-cam-list');
  if (!sheet || !list) return;
  list.textContent = '';
  _scanAllCameras.forEach(function(cam, i) {
    const row = document.createElement('button');
    row.className = 'scanner-cam-item' + (i === _scanCameraIdx ? ' active' : '');
    const nameEl = document.createElement('span');
    nameEl.textContent = _camLabel(cam, i);
    row.appendChild(nameEl);
    if (i === _scanCameraIdx) {
      const check = document.createElement('span');
      check.className = 'scanner-cam-check';
      check.textContent = '✓';
      row.appendChild(check);
    }
    row.addEventListener('click', function() {
      closeCamPicker();
      if (i !== _scanCameraIdx) _selectScanCamera(i);
    });
    list.appendChild(row);
  });
  sheet.classList.remove('hidden');
}

// Dismiss the picker without switching.
function closeCamPicker() {
  const sheet = document.getElementById('scanner-cam-sheet');
  if (sheet) sheet.classList.add('hidden');
}

// In-place camera swap. Stops old stream, opens new one by exact deviceId,
// assigns to video.srcObject. The scan loop keeps ticking; its readyState
// guard naturally skips frames until the new camera produces them.
async function _selectScanCamera(idx) {
  if (_scanSwitching || !_scanStream) return;
  if (idx < 0 || idx >= _scanAllCameras.length) return;
  if (_scanAllCameras[idx].deviceId === _scanActiveCameraId) return; // already on it

  _scanSwitching = true;
  _setScannerHint('Switching camera…');

  const oldStream = _scanStream;
  const video = document.getElementById('scanner-video');

  try {
    const cam = _scanAllCameras[idx];
    const newStream = await _getUserMediaWithTimeout(
      { video: { deviceId: { exact: cam.deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
      SCAN_CAMERA_OPEN_TIMEOUT_MS
    );

    // If scanner was closed while we were waiting, discard and bail
    if (!_scanStream) { _stopStream(newStream); return; }

    // Wire up the new stream to the video element first, then update _scanStream
    // so the scan loop's liveness check doesn't race with the srcObject change
    if (video) {
      video.srcObject = newStream;
      video.play().catch(function() {});
    }
    _scanCameraIdx = idx;
    _scanStream = newStream;

    // Release old camera only after new stream is already assigned
    _stopStream(oldStream);

    const track = newStream.getVideoTracks()[0];
    if (track && track.getSettings) {
      _scanActiveCameraId = track.getSettings().deviceId || null;
    }
    _applyScanTrackTuning(track);
    _scheduleTrackRetune(track);
    _resetScannerHint();
  } catch (err) {
    console.warn('Camera switch failed:', err);
    // Restore hint; old stream is still running so scanning continues
    _setScannerHint('Could not switch camera', 'err');
    setTimeout(_resetScannerHint, 2000);
  } finally {
    _scanSwitching = false;
  }
}

async function openScanner() {
  _scanMode = 'qr';
  await _openScannerInternal();
}

async function openLabelScanner() {
  _scanMode = 'label';
  await _openScannerInternal();
}

async function _openScannerInternal() {
  const overlay = document.getElementById('scanner-overlay');
  const video = document.getElementById('scanner-video');
  const canvas = document.getElementById('scanner-canvas');
  if (!overlay || !video || !canvas) return;

  closeScanner();
  const token = ++_scanSessionToken;
  overlay.classList.remove('hidden');
  _updateScannerUIForMode();

  if (_scanHintTimer) { clearTimeout(_scanHintTimer); _scanHintTimer = null; }
  _scanCooldown = false;
  _setScannerHint('Loading scanner…');

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    _setScannerHint('Camera not available — requires HTTPS', 'err');
    return;
  }

  // In label mode we skip QR decoder setup
  if (_scanMode === 'label') {
    _setScannerHint('Starting camera…');
    // fall through to camera init below
  } else {
  const decoderReady = await _ensureScanDecoders();
  if (token !== _scanSessionToken) return;
  if (!decoderReady) {
    _setScannerHint('QR decoder unavailable — check connection and reload', 'err');
    return;
  }
  }

  try {
    // If the user has manually selected a camera via switchScanCamera(), use it
    // as the first attempt. Otherwise fall back to the facingMode heuristic.
    const preferredId = _scanAllCameras.length > 0
      ? _scanAllCameras[_scanCameraIdx % _scanAllCameras.length].deviceId
      : null;

    const attempts = [
      { constraints: _scanVideoConstraints(preferredId),
        hint: preferredId ? 'Starting selected camera…' : 'Starting rear camera…' },
      // Keep zoom:1 hint so the telephoto avoidance still applies on the fallback.
      { constraints: { video: { facingMode: 'environment', zoom: { ideal: 1 } }, audio: false },
        hint: 'Retrying rear camera…' },
      { constraints: { video: true, audio: false },
        hint: 'Retrying camera…' },
    ];

    let stream = null;
    let lastErr = null;

    for (const attempt of attempts) {
      if (token !== _scanSessionToken) return;
      let candidate = null;
      try {
        _setScannerHint(attempt.hint);
        candidate = await _getUserMediaWithTimeout(attempt.constraints, SCAN_CAMERA_OPEN_TIMEOUT_MS);
        if (token !== _scanSessionToken) {
          _stopStream(candidate);
          return;
        }

        _scanStream = candidate;
        video.srcObject = candidate;
        // On Android, play() can throw AbortError if srcObject changes before
        // it settles. Treat that the same as a stream failure so we retry.
        try { await video.play(); } catch (playErr) {
          if (playErr.name !== 'AbortError') throw playErr;
          throw new Error('video_play_aborted');
        }
        await _ensureVideoReady(video);
        await _ensureVideoFrames(video);

        if (_scanStream !== candidate || token !== _scanSessionToken) {
          _stopStream(candidate);
          return;
        }

        stream = candidate;
        break;
      } catch (err) {
        lastErr = err;
        if (candidate) _stopStream(candidate);
        if (_scanStream === candidate) _scanStream = null;
        if (video && video.srcObject === candidate) video.srcObject = null;
      }
    }

    if (!stream) throw lastErr || new Error('camera_open_failed');

    let track = stream.getVideoTracks()[0];
    if (track && track.getSettings) {
      _scanActiveCameraId = track.getSettings().deviceId || null;
    }

    // On the very first open, enumerate cameras now that permission is granted
    // (labels are empty before getUserMedia). Then auto-switch away from telephoto.
    if (_scanAllCameras.length === 0) {
      await _discoverCameras();
      if (token !== _scanSessionToken) return;

      // Record which index in _scanAllCameras we're currently on
      if (_scanActiveCameraId && _scanAllCameras.length > 0) {
        const idx = _scanAllCameras.findIndex(function(c) { return c.deviceId === _scanActiveCameraId; });
        if (idx >= 0) _scanCameraIdx = idx;
      }

      // If we landed on a telephoto lens, do an inline swap to the next camera.
      // This does NOT restart the scanner — we just swap the stream before the
      // scan loop starts, so it's transparent to the user.
      if (_isLikelyTelephoto(track) && _scanAllCameras.length > 1) {
        _scanCameraIdx = (_scanCameraIdx + 1) % _scanAllCameras.length;
        const nextCam = _scanAllCameras[_scanCameraIdx];
        try {
          const nextStream = await _getUserMediaWithTimeout(
            { video: { deviceId: { exact: nextCam.deviceId }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false },
            SCAN_CAMERA_OPEN_TIMEOUT_MS
          );
          if (token !== _scanSessionToken) { _stopStream(nextStream); return; }

          _stopStream(stream);
          stream = nextStream;
          _scanStream = nextStream;
          video.srcObject = nextStream;
          try { await video.play(); } catch (e) {}
          await _ensureVideoReady(video);
          await _ensureVideoFrames(video);
          if (token !== _scanSessionToken) return;

          track = nextStream.getVideoTracks()[0];
          if (track && track.getSettings) {
            _scanActiveCameraId = track.getSettings().deviceId || null;
          }
        } catch (switchErr) {
          console.warn('Auto-switch from telephoto failed:', switchErr);
          _scanCameraIdx = (_scanCameraIdx - 1 + _scanAllCameras.length) % _scanAllCameras.length;
        }
      }
    }

    _updateScanCamBtn();
    _applyScanTrackTuning(track);
    _scheduleTrackRetune(track);
    _resetScannerHint();
    _startScanLoop(video, canvas, token);
  } catch (err) {
    const msg = err.name === 'NotAllowedError'   ? 'Camera permission denied'
              : err.name === 'NotFoundError'     ? 'No camera found on this device'
              : err.name === 'NotReadableError'  ? 'Camera is busy in another app'
              : err.name === 'TimeoutError' || err.message === 'camera_timeout' || err.message === 'metadata_timeout' || err.message === 'frame_timeout'
                                                  ? 'Camera start timed out — close other camera apps and retry'
              : err.message === 'video_error'     ? 'Camera video stream failed to start'
              : 'Camera unavailable: ' + (err.message || err.name);
    _setScannerHint(msg, 'err');
  }
}

function _startScanLoop(video, canvas, token) {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    _setScannerHint('Camera frame processing unavailable', 'err');
    return;
  }

  let lastDecodeAt = 0;
  let decodeBusy = false;
  let decodeCount = 0;

  function tick(ts) {
    if (!_scanStream || token !== _scanSessionToken) return;
    _scanAnimId = requestAnimationFrame(tick);

    if (_scanCooldown || decodeBusy) return;
    if (_scanMode === 'label') return; // skip QR decoding in label mode
    if (ts - lastDecodeAt < SCAN_DECODE_INTERVAL_MS) return;
    if (video.readyState < video.HAVE_CURRENT_DATA) return;
    if (!_syncScanCanvasSize(video, canvas)) return;
    lastDecodeAt = ts;
    decodeCount += 1;
    decodeBusy = true;

    (async function() {
      let text = null;
      const runBarcodePass = !!_scanBarcodeDetector && (decodeCount % SCAN_BARCODE_PASS_EVERY === 0);
      const runBarcodeCanvasPass = !!_scanBarcodeDetector && (decodeCount % SCAN_BARCODE_CANVAS_PASS_EVERY === 0);
      const runFullJsQrPass = decodeCount % SCAN_JSQR_FULL_PASS_EVERY === 0;

      if (runBarcodePass) text = await _decodeWithBarcodeDetector(video, true);
      if (!text) text = _decodeWithJsQr(video, canvas, ctx, runFullJsQrPass);
      if (!text && runBarcodeCanvasPass) text = await _decodeWithBarcodeDetector(canvas, false);
      if (text && !_scanCooldown && _scanMode === 'qr') _handleScanResult(text);
    })().catch(function(err) {
      console.error('QR frame decode failed:', err);
    }).finally(function() {
      decodeBusy = false;
    });
  }
  _scanAnimId = requestAnimationFrame(tick);
}

function _extractSlotIdFromScan(text) {
  const raw = String(text || '').trim();
  if (!raw) return null;
  if (/^slot_[a-z0-9_-]+$/i.test(raw)) return raw;
  if (/^slot[:=/\s-]+(slot_[a-z0-9_-]+)$/i.test(raw)) return raw.replace(/^slot[:=/\s-]+/i, '');

  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.slot === 'string' && parsed.slot.trim()) return parsed.slot.trim();
      if (parsed && typeof parsed.slotId === 'string' && parsed.slotId.trim()) return parsed.slotId.trim();
    } catch (e) {}
  }

  const candidates = [raw];
  try {
    const decoded = decodeURIComponent(raw);
    if (decoded !== raw) candidates.push(decoded);
  } catch (e) {}

  for (const candidate of candidates) {
    try {
      const url = new URL(candidate, window.location.href);
      const fromSearch = url.searchParams.get('slot') || url.searchParams.get('slotId');
      if (fromSearch) return fromSearch.trim();

      const pathSlot = (url.pathname || '').match(/(?:^|\/)(slot_[a-z0-9_-]+)/i);
      if (pathSlot && pathSlot[1]) return pathSlot[1];

      if (url.hash) {
        const hash = url.hash.startsWith('#') ? url.hash.slice(1) : url.hash;
        const hashQuery = hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : hash;
        const hashParams = new URLSearchParams(hashQuery);
        const fromHash = hashParams.get('slot') || hashParams.get('slotId');
        if (fromHash) return fromHash.trim();
        const hashSlot = hash.match(/(?:^|\/)(slot_[a-z0-9_-]+)/i);
        if (hashSlot && hashSlot[1]) return hashSlot[1];
      }
    } catch (e) {}

    const qsMatch = candidate.match(/[?&#](?:slot|slotId)=([^&#\s]+)/i) || candidate.match(/^(?:slot|slotId)=([^&#\s]+)$/i);
    if (qsMatch && qsMatch[1]) {
      try { return decodeURIComponent(qsMatch[1]).trim(); }
      catch (e) { return qsMatch[1].trim(); }
    }

    const embedded = candidate.match(/\bslot_[a-z0-9_-]+\b/i);
    if (embedded && embedded[0]) return embedded[0];
  }

  return null;
}

function _findSlotById(slotId) {
  if (!slotId) return null;
  return slots.find(function(s) { return s.id === slotId; })
      || slots.find(function(s) { return String(s.id).toLowerCase() === String(slotId).toLowerCase(); })
      || null;
}

function _handleScanResult(text) {
  const slotId = _extractSlotIdFromScan(text);
  const slot = _findSlotById(slotId);

  if (!slotId) {
    _withScanCooldown('QR detected, but no rack slot ID found', 'err', 1400);
    return;
  }

  if (slot) {
    _scanCooldown = true;
    _setScannerHint('Found!', 'ok');
    setTimeout(function() {
      closeScanner();
      goSlot(slot.id);
    }, 300);
  } else {
    _withScanCooldown('Slot not found in this cellar — keep scanning', 'err', 1400);
  }
}

function _updateScannerUIForMode() {
  const title = document.querySelector('.scanner-title');
  const hint = document.getElementById('scanner-hint');
  const frame = document.querySelector('.scanner-frame');
  const line = document.querySelector('.scanner-line');
  const shutter = document.getElementById('scanner-shutter');

  if (_scanMode === 'label') {
    if (title) title.textContent = t('scan_label_title') || 'Scan wine label';
    if (hint) hint.textContent = t('scan_label_hint') || 'Point camera at the wine label';
    if (frame) frame.style.display = 'none';
    if (line) line.style.display = 'none';
    if (shutter) shutter.classList.remove('hidden');
  } else {
    if (title) title.textContent = t('scan_rack_tag') || 'Scan rack tag';
    if (hint) hint.textContent = t('scan_rack_hint') || 'Point at a rack QR tag';
    if (frame) frame.style.display = '';
    if (line) line.style.display = '';
    if (shutter) shutter.classList.add('hidden');
  }
}

async function captureLabelPhoto() {
  const video = document.getElementById('scanner-video');
  const canvas = document.getElementById('scanner-canvas');
  if (!video || !canvas || !video.videoWidth) return;

  // Draw current video frame to canvas
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  // Convert to blob for compression
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  if (!blob) {
    toast(t('photo_capture_failed') || 'Photo capture failed');
    return;
  }

  // Run through existing compressPhoto pipeline (expects a File-like object)
  const file = new File([blob], 'label.jpg', { type: 'image/jpeg' });
  try {
    const dataUrl = await compressPhoto(file);
    appForm.photo = dataUrl;
    closeScanner();
    render();

    // Optionally run OCR
    if (localStorage.getItem('cave_ocr_enabled') === '1') {
      _runLabelOcr(dataUrl);
    }
  } catch (e) {
    toast(t('photo_compress_failed') || 'Could not process photo');
  }
}

async function _runLabelOcr(imageDataUrl) {
  toast(t('ocr_reading'), 'ok');
  try {
    const lines = await runOcr(imageDataUrl);
    if (lines && lines.length) {
      _showOcrResults(lines);
    } else {
      toast(t('ocr_no_text') || 'No readable text found on label');
    }
  } catch (e) {
    toast(t('ocr_failed') || 'Label reading failed');
  }
}

function _showOcrResults(lines) {
  // Show a simple modal with extracted text lines; user taps one to seed search
  const existing = document.getElementById('ocr-results-modal');
  if (existing) existing.remove();

  const modal = document.createElement('div');
  modal.id = 'ocr-results-modal';
  modal.className = 'ocr-modal';
  modal.innerHTML = `
    <div class="ocr-modal-backdrop" onclick="this.parentElement.remove()"></div>
    <div class="ocr-modal-panel">
      <h3>${t('ocr_found_words') || 'Words found on label'}</h3>
      <p class="ocr-modal-hint">${t('ocr_tap_to_search') || 'Tap a line to search the wine database'}</p>
      <div class="ocr-lines">
        ${lines.map(l => `<button class="ocr-line" type="button">${esc(l)}</button>`).join('')}
      </div>
      <button class="ocr-dismiss" type="button" onclick="document.getElementById('ocr-results-modal').remove()">
        ${t('close') || 'Close'}
      </button>
    </div>
  `;

  modal.querySelectorAll('.ocr-line').forEach(btn => {
    btn.addEventListener('click', function() {
      const text = this.textContent;
      modal.remove();
      // Seed the wine search field if it exists
      const searchInp = document.getElementById('wine-db-search');
      if (searchInp) {
        searchInp.value = text;
        searchInp.focus();
        searchInp.dispatchEvent(new Event('input'));
      }
    });
  });

  document.body.appendChild(modal);
}

function closeScanner() {
  _scanSessionToken += 1;
  if (_scanAnimId) { cancelAnimationFrame(_scanAnimId); _scanAnimId = null; }
  if (_scanHintTimer) { clearTimeout(_scanHintTimer); _scanHintTimer = null; }
  if (_scanRetuneTimer) { clearTimeout(_scanRetuneTimer); _scanRetuneTimer = null; }
  if (_scanStream) { _scanStream.getTracks().forEach(t => t.stop()); _scanStream = null; }
  const video = document.getElementById('scanner-video');
  if (video) { video.pause(); video.srcObject = null; }
  const overlay = document.getElementById('scanner-overlay');
  if (overlay) overlay.classList.add('hidden');
  _scanCooldown = false;
  _scanSwitching = false;
  _scanActiveCameraId = null;
  _scanMode = 'qr';
  _updateScannerUIForMode();
  // _scanAllCameras and _scanCameraIdx are intentionally preserved across
  // close/re-open: the camera list is stable for the lifetime of the page,
  // and _scanCameraIdx remembers the user's (or auto-switch's) last choice so
  // the next open goes directly to the right camera without re-enumerating.
  // Hide button and picker while the overlay is closed; openScanner shows them again.
  const _camBtn = document.getElementById('scanner-cam-btn');
  if (_camBtn) _camBtn.style.display = 'none';
  closeCamPicker();
}

// ── Auth screen routing ───────────────────────────────────────────────────────
function showAuth() {
  document.getElementById('auth').classList.remove('hidden');
  document.getElementById('app').classList.add('hidden');
  const needsSetup = !hasHardcodedPw() && !localStorage.getItem('cave_pw_bootstrap');
  document.getElementById('auth-setup').classList.toggle('hidden', !needsSetup);
  document.getElementById('auth-login').classList.toggle('hidden', needsSetup);
  if (!needsSetup) setTimeout(() => document.getElementById('login-pw')?.focus(), 80);
}

// ── App initialisation ────────────────────────────────────────────────────────
async function initApp() {
  document.documentElement.setAttribute('data-theme', getEffectiveTheme());
  if (appTheme === 'system' && window.matchMedia) {
    _systemThemeMq = window.matchMedia('(prefers-color-scheme: light)');
    _systemThemeMq.addEventListener('change', applyTheme);
  }

  // Initialise local wine database in background
  initWineDatabase().catch(() => {});

  const local = loadLocal();
  wines = (local || SAMPLES.map(w => ({ ...w }))).map(migrateWine);
  if (!local) saveLocal();

  slots = loadSlots() || [];

  // Check for legacy URL params (slot QR scan or manifest shortcuts) and rewrite to paths
  const urlParams = new URLSearchParams(window.location.search);
  const slotParam = urlParams.get('slot');
  const viewParam = urlParams.get('view');
  if (slotParam) {
    window.history.replaceState({}, '', `/slot/${slotParam}`);
    pendingSlotLookup = slotParam;
  }
  if (viewParam) {
    window.history.replaceState({}, '', viewParam === 'add' ? '/wine/new' : `/${viewParam}`);
  }

  document.getElementById('auth').classList.add('hidden');
  document.getElementById('app').classList.remove('hidden');

  // Apply route from URL, or fall back to dashboard / pending slot lookup
  const path = window.location.pathname;
  if (path && path !== '/' && path !== '/index.html') {
    applyRoute(parsePath(path));
  } else if (pendingSlotLookup) {
    selectedSlot = pendingSlotLookup;
    pendingSlotLookup = null;
    view = 'slotlookup';
    render();
    syncUrl();
  } else {
    view = 'dashboard';
    render();
    syncUrl();
  }

  if (fbConfigured() && fbInit()) {
    setSyncUI('syncing');
    // Serialize auth before parallel reads to avoid race conditions
    await fbSignIn();
    const [remote, remoteSlots] = await Promise.all([
      loadFromFirestore(),
      loadSlotsFromFirestore(),
    ]);
    let needsRender = false;

    // Wines: compare timestamps. Only overwrite local if remote is newer.
    const localWinesAt = getLocalSavedAt();
    if (remote) {
      if (remote.updatedAt > localWinesAt) {
        wines = (remote.wines || []).map(migrateWine);
        saveLocal();
        needsRender = true;
      } else if (localWinesAt > remote.updatedAt) {
        await syncToFirestore();
      }
    } else if (wines.length || localWinesAt > 0) {
      await syncToFirestore();
    }

    // Slots: same logic
    const localSlotsAt = getSlotsSavedAt();
    if (remoteSlots) {
      if (remoteSlots.updatedAt > localSlotsAt) {
        slots = remoteSlots.slots || [];
        saveSlots();
        needsRender = true;
      } else if (localSlotsAt > remoteSlots.updatedAt) {
        await syncSlotsToFirestore();
      }
    } else if (slots.length || localSlotsAt > 0) {
      await syncSlotsToFirestore();
    }

    if (needsRender) render();
    await startRealtime();
    await startSlotsRealtime();
  }
}

// ── Bootstrap ─────────────────────────────────────────────────────────────────
(function init() {
  if (isLoggedIn()) initApp();
  else              showAuth();
})();
