// ════════════════════════════════════════════════════════════════════════════
//  render.js — all UI rendering functions
// ════════════════════════════════════════════════════════════════════════════

// Colour for the drink-status strip shown on cards and list rows.
const STRIP_COLORS = { aging:'var(--amber)', ready:'var(--green)', peak:'var(--red)', none:'transparent' };
// Colour for the drink-status hint text in the add/edit form.
const HINT_COLORS  = { aging:'var(--amber)', ready:'var(--green)', peak:'var(--red)' };

/** Look up the external DB record linked to a user's wine. */
function getDbMatchForWine(w) {
  if (!w || !w.dbMatchId) return null;
  return getWineById(w.dbMatchId);
}

/** Render the DB-match info badge used in the form. */
function _renderFormDbMatch(f) {
  const dbMatch = f.dbMatchId ? getWineById(f.dbMatchId) : null;
  if (!dbMatch && !f.xRating) return '';
  const wine = dbMatch || { name: f.name, producer: f.producer, region: f.region, xRating: f.xRating };
  return `
  <div class="db-match-info">
    <div class="db-match-row">
      <span class="db-match-badge">${ic('search', 11)} ${t('matched_from_db')}</span>
      <span class="db-match-name">${esc(wine.name)}${wine.producer ? ' · ' + esc(wine.producer) : ''}${wine.region ? ' · ' + esc(wine.region) : ''}</span>
      ${wine.xRating != null ? `<span class="db-match-rating">${wine.xRating.toFixed(1)}/5</span>` : ''}
      <button type="button" class="db-match-unlink" onclick="appForm.dbMatchId=null;appForm.xRating=null;render()">${t('unlink_db_match')}</button>
    </div>
  </div>`;
}

// ── Top-level render ──────────────────────────────────────────────────────────

function render() {
  renderSidebar();
  renderHeader();
  renderContent();
  document.querySelectorAll('.mob-ni').forEach(el => {
    const v = el.getAttribute('onclick')?.match(/'(\w+)'/)?.[1];
    el.classList.toggle('act', v === view);
  });

  // Shortcuts overlay
  let overlay = document.getElementById('shortcuts-overlay');
  if (_shortcutsOverlay) {
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.id = 'shortcuts-overlay';
      overlay.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;padding:20px';
      document.getElementById('app').appendChild(overlay);
    }
    overlay.innerHTML = `
      <div style="background:var(--bg2);border:1px solid var(--bdr);border-radius:var(--rl);padding:28px;max-width:420px;width:100%;box-shadow:var(--shadow-lg)">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px">
          <div style="font-size:18px;font-weight:600;font-family:var(--serif)">${t('shortcuts_title')}</div>
          <button class="btn btn-ghost btn-icon" onclick="hideShortcutsOverlay()">${ic('x', 16)}</button>
        </div>
        <div style="display:grid;gap:10px;font-size:13px;color:var(--txt2)">
          <div style="display:flex;justify-content:space-between"><span>Escape</span><span>${t('shortcut_esc')}</span></div>
          <div style="display:flex;justify-content:space-between"><span>Ctrl / ⌘ + N</span><span>${t('shortcut_new')}</span></div>
          <div style="display:flex;justify-content:space-between"><span>Ctrl / ⌘ + F</span><span>${t('shortcut_search')}</span></div>
          <div style="display:flex;justify-content:space-between"><span>D</span><span>${t('shortcut_dash')}</span></div>
          <div style="display:flex;justify-content:space-between"><span>C</span><span>${t('shortcut_cellar')}</span></div>
          <div style="display:flex;justify-content:space-between"><span>S</span><span>${t('shortcut_stats')}</span></div>
          <div style="display:flex;justify-content:space-between"><span>N</span><span>${t('shortcut_new')}</span></div>
          <div style="display:flex;justify-content:space-between"><span>↑ / ↓</span><span>${t('shortcut_navigate')}</span></div>
          <div style="display:flex;justify-content:space-between"><span>Enter</span><span>${t('shortcut_open')}</span></div>
          <div style="display:flex;justify-content:space-between"><span>E</span><span>${t('shortcut_edit')}</span></div>
          <div style="display:flex;justify-content:space-between"><span>1 – 5</span><span>${t('shortcut_rate')}</span></div>
          <div style="display:flex;justify-content:space-between"><span>?</span><span>${t('shortcut_help')}</span></div>
        </div>
      </div>`;
    overlay.style.display = '';
  } else if (overlay) {
    overlay.style.display = 'none';
  }
}

// ── Sidebar ───────────────────────────────────────────────────────────────────

function renderSidebar() {
  const navItems = [
    { v:'dashboard', i:'home',     l:t('nav_dashboard') },
    { v:'cellar',    i:'grid',     l:t('nav_cellar')    },
    { v:'stats',     i:'chart',    l:t('nav_stats')     },
    { v:'settings',  i:'settings', l:t('nav_settings')  },
  ];
  document.getElementById('sb-nav').innerHTML = navItems.map(n =>
    `<button class="ni${view === n.v ? ' act' : ''}" onclick="go('${n.v}')">${ic(n.i, 15)} ${n.l}</button>`
  ).join('');
  document.getElementById('sb-app-name').textContent = APP.name;
  document.getElementById('sb-total').textContent = totalBottles();
  const statLabel = document.getElementById('sb-stat-label');
  if (statLabel) statLabel.textContent = t('sb_stat_label');
  const statUnit = document.getElementById('sb-stat-unit');
  if (statUnit) statUnit.textContent = t('sb_stat_unit');
  if (!fbConfigured()) setSyncUI('local');

  const foot = document.getElementById('sb-footer-extra');
  if (foot) foot.innerHTML = isAdmin()
    ? `<div class="sb-admin-badge">${ic('shield', 11)} Admin</div>`
    : '';
}

// ── Header ────────────────────────────────────────────────────────────────────

function renderHeader() {
  const hd = document.getElementById('header');
  if (view === 'dashboard') {
    hd.innerHTML = `
      <div><div class="hd-title">${t('dash_title')}</div><div class="hd-sub">${t('dash_sub')}</div></div>
      <div class="hd-actions"><button class="btn btn-prim" onclick="startAdd()">${ic('plus')} ${t('btn_add_wine')}</button></div>`;

  } else if (view === 'cellar') {
    const onWishlist   = cellarTab === 'wishlist';
    const cellarWines  = wines.filter(w => !w.wishlist);
    const wlWines      = wines.filter(w =>  w.wishlist);
    const cn = cellarWines.length, cb = totalBottles(), wn = wlWines.length;
    const sub = onWishlist
      ? (wn === 1 ? t('wishlist_sub', { n:wn }) : t('wishlist_sub_pl', { n:wn }))
      : (cn === 1 ? t('cellar_sub', { n:cn, b:cb }) : t('cellar_sub_pl', { n:cn, b:cb }));
    const filterBadge = countActiveFilters() > 0 ? `<span class="filter-badge">${countActiveFilters()}</span>` : '';
    hd.innerHTML = `
      <div>
        <div class="hd-title">${onWishlist ? t('wishlist_title') : t('cellar_title')}</div>
        <div class="hd-sub">${sub}</div>
      </div>
      <div class="hd-actions">
        ${!onWishlist ? `<button class="btn btn-ghost btn-icon${showFilterPanel ? ' act' : ''}" onclick="showFilterPanel=!showFilterPanel;renderContent()" title="Filters" style="position:relative">${ic('filter', 14)}${filterBadge}</button>` : ''}
        ${!onWishlist ? `<button class="btn btn-ghost btn-icon${selectMode ? ' act' : ''}" onclick="toggleSelectMode()" title="Select">${ic('check', 14)}</button>` : ''}
        <button class="btn btn-ghost btn-icon" onclick="viewMode=viewMode==='grid'?'list':'grid';render()" title="${t('toggle_view')}">${ic(viewMode === 'grid' ? 'listview' : 'gridview', 15)}</button>
        <button class="btn btn-ghost btn-icon" onclick="startQuickAdd()" title="Quick add">${ic('zap', 14)}</button>
        <button class="btn btn-prim" onclick="startAdd()">${ic(onWishlist ? 'bookmark' : 'plus')} ${onWishlist ? t('btn_add_wishlist') : t('btn_add_wine')}</button>
      </div>`;

  } else if (view === 'detail') {
    const w = wines.find(x => x.id === selectedId);
    hd.innerHTML = `
      <div class="hd-left">
        <button class="back-btn" onclick="go('cellar')">${ic('back', 14)} ${t('back')}</button>
        <div class="hd-sep"></div>
        <div style="font-size:13px;color:var(--txt2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${w ? esc(w.name) : ''}</div>
      </div>
      <div class="hd-actions">
        <button class="btn" onclick="startEdit('${selectedId}')">${ic('edit')} ${t('btn_edit')}</button>
        <button class="btn btn-danger" onclick="confirmDelete('${selectedId}')">${ic('trash')}</button>
      </div>`;

  } else if (view === 'form') {
    const isWL = appForm.wishlist;
    const formTitle = editId ? t('form_edit_title') : (quickAdd ? 'Quick Add' : (isWL ? t('form_add_wl_title') : t('form_add_title')));
    const btnLabel  = editId ? t('btn_save') : (isWL ? t('btn_add_to_wishlist') : t('btn_add_to_cellar'));
    hd.innerHTML = `
      <div class="hd-left">
        <button class="back-btn" onclick="cancelForm()">${ic('back', 14)} ${t('back')}</button>
        <div class="hd-sep"></div>
        <div class="hd-title" style="font-size:18px">${formTitle}${quickAdd ? ` <span style="font-size:11px;color:var(--txt3);font-weight:400;vertical-align:middle">— <a href="#" onclick="quickAdd=false;renderContent();return false" style="color:var(--txt2)">${t('form_more_details')}</a></span>` : ''}</div>
      </div>
      <div class="hd-actions">
        <button class="btn btn-prim" onclick="submitForm()">${ic(isWL ? 'bookmark' : 'plus')} ${btnLabel}</button>
      </div>`;

  } else if (view === 'stats') {
    hd.innerHTML = `<div><div class="hd-title">${t('stats_title')}</div><div class="hd-sub">${t('stats_sub')}</div></div>`;

  } else if (view === 'rack') {
    const rackSub = slots.length === 1 ? t('rack_header_sub', { n: slots.length }) : t('rack_header_sub_pl', { n: slots.length });
    hd.innerHTML = `
      <div class="hd-left">
        <button class="back-btn" onclick="go('settings')">${ic('back', 14)} ${t('nav_settings')}</button>
        <div class="hd-sep"></div>
        <div><div class="hd-title">${t('rack_title')}</div><div class="hd-sub">${rackSub}</div></div>
      </div>
      <div class="hd-actions">
        <button class="btn btn-ghost" onclick="window.print()" title="${t('btn_print_tags')}">${ic('download', 14)} ${t('btn_print_tags')}</button>
      </div>`;

  } else if (view === 'slotlookup') {
    const s = slots.find(x => x.id === selectedSlot);
    hd.innerHTML = `
      <div class="hd-left">
        <button class="back-btn" onclick="go('dashboard')">${ic('back', 14)} ${t('nav_dashboard')}</button>
        <div class="hd-sep"></div>
        <div style="font-size:13px;color:var(--txt2)">${s ? esc(s.label) : 'Slot lookup'}</div>
      </div>`;

  } else if (view === 'settings') {
    hd.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px">
        <div class="hd-title">${t('settings_title')}</div>
        ${isAdmin() ? `<span class="admin-pill">${ic('shield', 11)} Admin</span>` : ''}
      </div>`;
  }
}

// ── Content router ────────────────────────────────────────────────────────────

function _initCharts() { setTimeout(() => window.initCharts && window.initCharts(), 50); }

function renderContent() {
  const c = document.getElementById('content');
  if      (view === 'dashboard')  { c.innerHTML = renderDash();       _initCharts(); }
  else if (view === 'cellar')       c.innerHTML = renderCellar();
  else if (view === 'detail')       c.innerHTML = renderDetail();
  else if (view === 'form')         c.innerHTML = renderForm();
  else if (view === 'stats')      { c.innerHTML = renderStats();       _initCharts(); }
  else if (view === 'settings')     c.innerHTML = renderSettings();
  else if (view === 'rack')       { c.innerHTML = renderRack();        setTimeout(initQRCodes, 80); }
  else if (view === 'slotlookup')   c.innerHTML = renderSlotLookup();
}

function initQRCodes() {
  if (typeof QRCode === 'undefined') return;
  document.querySelectorAll('[data-qr-url]').forEach(function(el) {
    if (el.childNodes.length) return; // already rendered
    try {
      new QRCode(el, {
        text: el.getAttribute('data-qr-url'),
        width: 110, height: 110,
        colorDark: '#1a0a00', colorLight: '#ffffff',
        correctLevel: QRCode.CorrectLevel.M,
      });
    } catch(e) {}
  });
}

// ── Dashboard ─────────────────────────────────────────────────────────────────

function renderDash() {
  const cc   = colorCounts();
  const tot  = totalBottles();
  const wlCnt = wishlistCount();
  const cellarWines = wines.filter(w => !w.wishlist);
  const recent = [...cellarWines].sort((a,b) => new Date(b.dateAdded) - new Date(a.dateAdded)).slice(0, 6);
  const readyWines = cellarWines.filter(w => drinkStatus(w) === 'ready');
  const readyCount = readyWines.reduce((s, w) => s + w.quantity, 0);
  const peakWines  = cellarWines.filter(w => drinkStatus(w) === 'peak');
  const peakCount  = peakWines.reduce((s, w) => s + w.quantity, 0);
  const totalConsumed = cellarWines.reduce((s, w) => s + (w.consumed || []).length, 0);
  const drinkTonight = readyWines.sort((a,b) => (b.rating||0)-(a.rating||0)).slice(0, 3);

  return `
  ${peakCount > 0 ? `
  <div class="dash-alert" onclick="activeFilters={status:['peak']};go('cellar')">
    ${ic('clock', 14)}
    <span><strong>${peakCount} bottle${peakCount > 1 ? 's' : ''}</strong> past peak — drink soon</span>
    <span style="color:var(--txt3);font-size:11px;margin-left:auto">View →</span>
  </div>` : ''}
  <div class="sg">
    <div class="sc sc-link" onclick="go('cellar')"><div class="sc-label">${t('stat_bottles')}</div><div class="sc-val">${tot}</div><div class="sc-unit">${t('stat_bottles_unit')}</div></div>
    <div class="sc sc-link" onclick="go('cellar')"><div class="sc-label">${t('stat_unique')}</div><div class="sc-val">${cellarWines.length}</div><div class="sc-unit">${t('stat_unique_unit')}</div></div>
    <div class="sc sc-link" onclick="activeFilters={status:['ready']};go('cellar')"><div class="sc-label">${t('stat_ready')}</div><div class="sc-val" style="color:var(--green)">${readyCount}</div><div class="sc-unit">${t('stat_ready_unit')}</div></div>
    <div class="sc sc-link" onclick="go('stats')"><div class="sc-label">${t('stat_consumed')}</div><div class="sc-val">${totalConsumed}</div><div class="sc-unit">${t('stat_consumed_unit')}</div></div>
  </div>
  ${drinkTonight.length ? `
  <div class="sect-t" style="margin-top:4px">${t('dash_drink_tonight')}</div>
  <div class="dash-tonight">
    ${drinkTonight.map(w => {
      const wt = WT[w.color] || WT.red;
      const photoUrl = safePhotoUrl(w.photo);
      return `<div class="tonight-card" onclick="openDetail('${w.id}')" style="${photoUrl ? `background-image:url('${photoUrl}');background-size:cover;background-position:center` : `background:${wt.bg}`}">
        <div class="tonight-overlay"></div>
        <div class="tonight-body">
          <div class="tonight-name">${esc(w.name)}</div>
          <div class="tonight-sub">${esc(w.producer || '')}${w.vintage ? ' · ' + w.vintage : ''}</div>
          ${w.rating ? `<div style="color:var(--gold);font-size:12px;margin-top:4px">${'★'.repeat(w.rating)}</div>` : ''}
        </div>
      </div>`;
    }).join('')}
  </div>` : ''}
  <div class="dash-two">
    <div>
      <div class="sect-t">${t('dash_by_color')}</div>
      ${Object.entries(WT).map(([k, v]) => {
        const cnt = cc[k] || 0, pct = tot ? Math.round(cnt / tot * 100) : 0;
        return `<div class="bar-row">
          <span class="bar-label bar-label-w" style="display:flex;align-items:center;gap:5px">
            <span class="dot" style="background:${v.dot}"></span>${t('color_' + k)}
          </span>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${v.dot}"></div></div>
          <span class="bar-count">${cnt}</span>
        </div>`;
      }).join('')}
    </div>
    <div>
      <div class="sect-t">${t('dash_recent')}</div>
      ${recent.length ? recent.map(w => {
        const wt = WT[w.color] || WT.red;
        const ds = drinkStatus(w), dl = drinkLabel(w);
        const rrStripColor = STRIP_COLORS[ds] || 'transparent';
        return `<div class="recent-row" onclick="openDetail('${w.id}')">
          <div class="rr-strip" style="background:${rrStripColor}"></div>
          <div style="flex:1;min-width:0">
            <div class="rr-name">${esc(w.name)}</div>
            <div class="rr-sub">${esc(w.producer || '')}${w.vintage ? ' · ' + w.vintage : ''}${dl ? ' · <span class="ds-inline ds-' + ds + '">' + dl + '</span>' : ''}</div>
          </div>
          <div class="rr-right"><span class="qty-pill">${w.quantity} btl</span><span class="dot" style="background:${wt.dot}"></span></div>
        </div>`;
      }).join('') : `<div style="color:var(--txt3);font-size:12.5px;padding:18px 0">${t('dash_no_wines')}</div>`}
    </div>
  </div>
  ${wlCnt > 0 ? `
  <div class="wishlist-callout" onclick="cellarTab='wishlist';go('cellar')">
    ${ic('bookmark', 13)}
    <span>${wlCnt === 1 ? t('dash_wishlist_n', { n:wlCnt }) : t('dash_wishlist_n_pl', { n:wlCnt })}</span>
    <span style="color:var(--txt3);font-size:11px;margin-left:auto">${t('dash_view_arrow')}</span>
  </div>` : ''}`;
}

// ── Cellar ────────────────────────────────────────────────────────────────────

function renderCellar() {
  const fw          = filteredWines();
  const onWishlist  = cellarTab === 'wishlist';
  const cellarCount = wines.filter(w => !w.wishlist).length;
  const wlCount     = wishlistCount();
  const tabWines    = wines.filter(w => !!w.wishlist === onWishlist);
  const hasFilters  = search || filterColor !== 'all' || countActiveFilters() > 0;

  const countries = allCountries();
  const tags      = allTags();
  const sections  = allSections();

  const filterPanel = (!onWishlist && showFilterPanel) ? `
  <div class="filter-panel">
    <div class="fp-row">
      <div class="fp-label">${t('filter_status')}</div>
      <div class="fp-chips">
        ${['aging','ready','peak','none'].map(s => {
          const on = (activeFilters.status || []).includes(s);
          const lbl = { aging: t('drink_aging'), ready: t('drink_ready'), peak: t('drink_peak'), none: '—' }[s];
          return `<button class="fp-chip${on ? ' act' : ''}" data-status="${s}" onclick="toggleFilterStatus(this.dataset.status)">${lbl}</button>`;
        }).join('')}
      </div>
    </div>
    <div class="fp-row">
      <div class="fp-label">${t('filter_min_rating')}</div>
      <div class="fp-chips">
        ${[1,2,3,4,5].map(n => `<button class="fp-chip${activeFilters.minRating === n ? ' act' : ''}" onclick="setFilterRating(${n})">${'★'.repeat(n)}</button>`).join('')}
      </div>
    </div>
    <div class="fp-row">
      <div class="fp-label">${t('field_vintage')}</div>
      <div style="display:flex;gap:6px;align-items:center">
        <input class="fp-input" id="vmin" type="number" placeholder="From" min="1900" max="2030" value="${activeFilters.vintageMin || ''}" oninput="setVintageRange(this.value, document.getElementById('vmax').value)" style="width:70px">
        <span style="color:var(--txt3)">–</span>
        <input class="fp-input" id="vmax" type="number" placeholder="To" min="1900" max="2030" value="${activeFilters.vintageMax || ''}" oninput="setVintageRange(document.getElementById('vmin').value, this.value)" style="width:70px">
      </div>
    </div>
    ${countries.length > 1 ? `<div class="fp-row">
      <div class="fp-label">${t('field_country')}</div>
      <div class="fp-chips">
        ${countries.map(c => {
          const on = (activeFilters.countries || []).includes(c);
          return `<button class="fp-chip${on ? ' act' : ''}" data-country="${esc(c)}" onclick="toggleFilterCountry(this.dataset.country)">${esc(c)}</button>`;
        }).join('')}
      </div>
    </div>` : ''}
    ${tags.length ? `<div class="fp-row">
      <div class="fp-label">${t('tags_title')}</div>
      <div class="fp-chips">
        ${tags.map(tag => {
          const on = (activeFilters.tags || []).includes(tag);
          return `<button class="fp-chip${on ? ' act' : ''}" data-tag="${esc(tag)}" onclick="toggleFilterTag(this.dataset.tag)">${esc(tag)}</button>`;
        }).join('')}
      </div>
    </div>` : ''}
    ${sections.length ? `<div class="fp-row">
      <div class="fp-label">${t('field_section')}</div>
      <div class="fp-chips">
        ${sections.map(s => `<button class="fp-chip${activeFilters.section === s ? ' act' : ''}" data-section="${esc(s)}" onclick="setFilterSection(this.dataset.section)">${esc(s)}</button>`).join('')}
      </div>
    </div>` : ''}
    ${countActiveFilters() > 0 ? `<div style="display:flex;justify-content:flex-end;padding-top:4px"><button class="btn btn-sm" onclick="clearActiveFilters()">${t('clear_filters')}</button></div>` : ''}
  </div>` : '';

  const batchBar = (selectMode && !onWishlist) ? `
  <div class="batch-bar">
    <span style="font-size:13px;color:var(--txt2)">${selectedIds.size} selected</span>
    <button class="btn btn-sm" onclick="selectAll()">All</button>
    <button class="btn btn-sm btn-danger" onclick="deleteSelected()" ${!selectedIds.size ? 'disabled' : ''}>${ic('trash', 12)} Delete</button>
    <button class="btn btn-sm" onclick="moveSelectedToWishlist()" ${!selectedIds.size ? 'disabled' : ''}>${ic('bookmark', 12)} Wishlist</button>
    <button class="btn btn-sm" onclick="toggleSelectMode()">${ic('x', 12)}</button>
  </div>` : '';

  return `
  <div class="tab-switcher">
    <button class="tab-btn${!onWishlist ? ' act' : ''}" onclick="cellarTab='cellar';renderContent()">
      ${ic('wine', 12)} ${t('tab_cellar')} (${cellarCount})
    </button>
    <button class="tab-btn${onWishlist ? ' act' : ''}" onclick="cellarTab='wishlist';renderContent()">
      ${ic('bookmark', 12)} ${t('tab_wishlist')} (${wlCount})
    </button>
  </div>
  ${filterPanel}
  ${batchBar}
  <div class="toolbar">
    <div class="search-wrap">
      ${ICONS.search}
      <input class="search-inp" placeholder="${t('search_placeholder')}" value="${esc(search)}" oninput="search=this.value;renderContent()">
      ${search ? `<button class="search-clear" onclick="search='';renderContent()" title="Clear">${ic('x', 11)}</button>` : ''}
    </div>
    <select class="slt" onchange="sortBy=this.value;renderContent()">
      <option value="dateAdded" ${sortBy==='dateAdded'?'selected':''}>${t('sort_date')}</option>
      <option value="name"      ${sortBy==='name'     ?'selected':''}>${t('sort_name')}</option>
      <option value="producer"  ${sortBy==='producer' ?'selected':''}>${t('sort_producer')}</option>
      <option value="vintage"   ${sortBy==='vintage'  ?'selected':''}>${t('sort_vintage')}</option>
      <option value="quantity"  ${sortBy==='quantity' ?'selected':''}>${t('sort_quantity')}</option>
      <option value="price"     ${sortBy==='price'    ?'selected':''}>${t('sort_price')}</option>
    </select>
    <button class="btn btn-ghost btn-icon" onclick="sortDir=sortDir==='asc'?'desc':'asc';renderContent()" title="${sortDir==='asc'?t('ascending'):t('descending')}">
      ${ic(sortDir === 'asc' ? 'sortasc' : 'sortdesc', 14)}
    </button>
  </div>
  <div class="pills">
    <span class="pill${filterColor==='all'?' act':''}" onclick="filterColor='all';renderContent()">${t('pill_all')} (${tabWines.length})</span>
    ${Object.entries(WT).map(([k, v]) => {
      const cnt = tabWines.filter(w => w.color === k).length;
      return cnt ? `<span class="pill${filterColor===k?' act':''}" onclick="filterColor='${k}';renderContent()">
        <span class="dot" style="background:${v.dot}"></span>${t('color_' + k)} (${cnt})</span>` : '';
    }).join('')}
  </div>
  ${fw.length === 0
    ? `<div class="empty">
        <div class="empty-icon">${ICONS[onWishlist ? 'bookmark' : 'wine']}</div>
        <div class="empty-t">${hasFilters ? t('empty_search_title') : (onWishlist ? t('empty_wishlist_title') : t('empty_cellar_title'))}</div>
        <div class="empty-s">${hasFilters ? t('empty_search_sub') : (onWishlist ? t('empty_wishlist_sub') : t('empty_cellar_sub'))}</div>
        ${!hasFilters && !onWishlist ? `<div style="margin-top:16px;display:flex;gap:8px;justify-content:center"><button class="btn btn-prim" onclick="startAdd()">${ic('plus')} Add your first wine</button><button class="btn btn-ghost" onclick="startQuickAdd()">${ic('zap')} Quick add</button></div>` : ''}
        ${hasFilters ? `<button class="btn btn-sm" style="margin-top:12px" onclick="search='';filterColor='all';clearActiveFilters()">Clear all filters</button>` : ''}
      </div>`
    : viewMode === 'grid'
      ? `<div class="wg">${fw.map(w => renderWineCard(w, search)).join('')}</div>`
      : renderWineList(fw, search)
  }`;
}

function renderWineCard(w, q) {
  const wt = WT[w.color] || WT.red;
  const dl = drinkLabel(w), dc = drinkClass(w);
  const ds = drinkStatus(w);
  const isSelected = selectMode && selectedIds.has(w.id);
  const tagChips = (w.tags || []).slice(0, 2).map(tag => `<span class="wc-tag">${esc(tag)}</span>`).join('');
  const extraTags = (w.tags || []).length > 2 ? `<span class="wc-tag wc-tag-more">+${(w.tags || []).length - 2}</span>` : '';

  const stripColor = STRIP_COLORS[ds] || 'transparent';

  if (w.wishlist) {
    return `
    <div class="wc wc-wishlist${isSelected ? ' wc-selected' : ''}" tabindex="0" onclick="${selectMode ? `event.stopPropagation();toggleSelectId('${w.id}')` : `openDetail('${w.id}')`}" onkeydown="if(event.key==='Enter'){event.preventDefault();${selectMode ? `toggleSelectId('${w.id}')` : `openDetail('${w.id}')`}}">
      <div class="wc-strip" style="background:${wt.dot}"></div>
      ${selectMode ? `<div class="wc-checkbox${isSelected ? ' checked' : ''}" onclick="event.stopPropagation();toggleSelectId('${w.id}')"><span>${isSelected ? '✓' : ''}</span></div>` : ''}
      <div class="wc-header">
        <span class="wc-type"><span class="dot" style="background:${wt.dot}"></span>${t('color_' + w.color)}</span>
        <span style="display:inline-flex;align-items:center;width:12px;height:12px;flex-shrink:0;color:var(--gold)">${ICONS.bookmark}</span>
      </div>
      <div class="wc-name">${q ? highlightMatch(w.name, q) : esc(w.name)}</div>
      <div class="wc-prod">${q ? highlightMatch(w.producer || '', q) : esc(w.producer || '')}</div>
      ${tagChips || extraTags ? `<div class="wc-tags">${tagChips}${extraTags}</div>` : ''}
      <div class="wc-foot">
        <span class="wc-vintage">${w.vintage || t('nv')}</span>
        <div class="wc-right">
          ${w.rating ? `<span class="wc-stars" style="color:var(--gold)">${'★'.repeat(w.rating)}</span>` : ''}
        </div>
      </div>
      <button class="wc-acquire" onclick="event.stopPropagation();acquireWine('${w.id}')" title="${t('acquire')}">${t('acquire')}</button>
    </div>`;
  }

  const photoUrl = safePhotoUrl(w.photo);
  const photoStyle = photoUrl
    ? `style="background-image:url('${photoUrl}');background-size:cover;background-position:center"`
    : '';

  return `
  <div class="wc${isSelected ? ' wc-selected' : ''}${w.quantity === 0 ? ' wc-empty' : ''}" tabindex="0" onclick="${selectMode ? `toggleSelectId('${w.id}')` : `openDetail('${w.id}')`}" onkeydown="if(event.key==='Enter'){event.preventDefault();${selectMode ? `toggleSelectId('${w.id}')` : `openDetail('${w.id}')`}}" ${photoStyle}>
    ${w.photo ? '<div class="wc-photo-overlay"></div>' : ''}
    <div class="wc-strip" style="background:${stripColor}"></div>
    ${selectMode ? `<div class="wc-checkbox${isSelected ? ' checked' : ''}" onclick="event.stopPropagation();toggleSelectId('${w.id}')"><span>${isSelected ? '✓' : ''}</span></div>` : ''}
    <div class="wc-header">
      <span class="wc-type"><span class="dot" style="background:${wt.dot}"></span>${t('color_' + w.color)}</span>
      ${dl ? `<span class="wc-status ${dc}">${dl}</span>` : ''}
    </div>
    <div class="wc-name">${q ? highlightMatch(w.name, q) : esc(w.name)}</div>
    <div class="wc-prod">${q ? highlightMatch(w.producer || '', q) : esc(w.producer || '')}</div>
    ${tagChips || extraTags ? `<div class="wc-tags">${tagChips}${extraTags}</div>` : ''}
    <div class="wc-foot">
      <span class="wc-vintage">${w.vintage || t('nv')}</span>
      <div class="wc-right">
        ${w.rating ? `<span class="wc-stars" style="color:var(--gold)">${'★'.repeat(w.rating)}</span>` : ''}
        <span class="qty-pill">${w.quantity} btl</span>
        <button class="wc-consume" onclick="event.stopPropagation();consumeBottle('${w.id}')" title="${t('consume_title')}">−1</button>
      </div>
    </div>
  </div>`;
}

function renderWineList(fw, q) {
  const onWishlist = cellarTab === 'wishlist';
  return `
  <div class="wl">
    <div style="display:flex;align-items:center;gap:14px;padding:6px 14px;font-size:10px;text-transform:uppercase;letter-spacing:2px;color:var(--txt3);font-weight:500">
      ${selectMode && !onWishlist ? '<span style="width:18px;flex-shrink:0"></span>' : ''}
      <span style="width:4px;flex-shrink:0"></span>
      <span style="flex:1">${t('col_wine')}</span>
      <span style="width:140px">${t('col_producer')}</span>
      <span style="width:110px">${t('col_region')}</span>
      <span style="width:50px;text-align:right">${t('col_year')}</span>
      <span style="width:50px;text-align:right">${t('col_qty')}</span>
      <span style="width:50px;text-align:right">${t('col_rating')}</span>
      ${onWishlist ? `<span style="width:76px;text-align:right"></span>` : ''}
    </div>
    ${fw.map(w => {
      const wt = WT[w.color] || WT.red;
      const ds = drinkStatus(w);
      const stripColor = STRIP_COLORS[ds] || 'transparent';
      const isSelected = selectMode && selectedIds.has(w.id);
      return `<div class="wl-row${isSelected ? ' wl-selected' : ''}${w.quantity === 0 && !onWishlist ? ' wc-empty' : ''}" tabindex="0" onclick="${selectMode && !onWishlist ? `toggleSelectId('${w.id}')` : `openDetail('${w.id}')`}" onkeydown="if(event.key==='Enter'){event.preventDefault();${selectMode && !onWishlist ? `toggleSelectId('${w.id}')` : `openDetail('${w.id}')`}}">
        ${selectMode && !onWishlist ? `<span class="wl-check${isSelected ? ' checked' : ''}" onclick="event.stopPropagation();toggleSelectId('${w.id}')">${isSelected ? '✓' : ''}</span>` : ''}
        <span class="wl-strip" style="background:${stripColor}"></span>
        <span class="wl-name">${q ? highlightMatch(w.name, q) : esc(w.name)}</span>
        <span class="wl-prod">${q ? highlightMatch(w.producer || '', q) : esc(w.producer || '')}</span>
        <span class="wl-region">${esc(w.region || '')}</span>
        <span class="wl-vintage">${w.vintage || t('nv')}</span>
        <span class="wl-qty">${w.quantity}</span>
        <span class="wl-stars" style="color:var(--gold)">${w.rating ? '★'.repeat(w.rating) : ''}</span>
        ${onWishlist ? `<span style="width:76px;text-align:right;flex-shrink:0"><button class="btn btn-sm" style="font-size:10.5px;padding:4px 10px;color:var(--gold);border-color:rgba(201,168,76,0.3)" onclick="event.stopPropagation();acquireWine('${w.id}')">${t('acquire')}</button></span>` : ''}
      </div>`;
    }).join('')}
  </div>`;
}

// ── Wine detail ───────────────────────────────────────────────────────────────

function renderDetail() {
  const w = wines.find(x => x.id === selectedId);
  if (!w) { go('cellar'); return ''; }
  const wt = WT[w.color] || WT.red;
  const dl = drinkLabel(w);
  const consumed = w.consumed || [];
  const assignedSlot = slotForWine(w.id);
  const displayLocation = w.location || (assignedSlot ? assignedSlot.label : '');

  // Related wines: same color or same country, sorted by rating desc
  const related = wines.filter(x => x.id !== w.id && !x.wishlist && (x.color === w.color || x.country === w.country))
    .sort((a, b) => (b.rating || 0) - (a.rating || 0)).slice(0, 6);

  const photoUrl = safePhotoUrl(w.photo);
  const photoHeader = photoUrl
    ? `<div class="det-photo-header" style="background-image:url('${photoUrl}')">
        <div class="det-photo-overlay"></div>
        <div class="det-photo-actions">
          <button class="btn btn-sm" onclick="event.stopPropagation();removePhoto('${w.id}')" style="font-size:11px">${ic('x', 11)} Remove photo</button>
        </div>
      </div>`
    : `<div class="det-color-header" style="background:${wt.bg}">
        <button class="btn btn-sm" onclick="pickPhoto('${w.id}')" style="font-size:11px">${ic('camera', 11)} Add photo</button>
      </div>`;

  const infoTab = `
    <div style="display:flex;align-items:flex-start;gap:10px;margin-bottom:14px;flex-wrap:wrap">
      <span class="det-badge" style="background:${wt.bg};color:${wt.tc}"><span class="dot" style="background:${wt.dot}"></span>${t('color_' + w.color)}</span>
      ${w.section ? `<span class="det-badge" style="background:var(--surf3);color:var(--txt2)">${esc(w.section)}</span>` : ''}
      ${w.wishlist
        ? `<span class="det-badge" style="background:rgba(201,168,76,0.12);color:var(--gold)">${ic('bookmark',11)} ${t('wishlist_badge')}</span>`
        : dl ? `<span class="wc-status ${drinkClass(w)}" style="padding:5px 12px;border-radius:20px;font-size:9.5px;font-weight:600;letter-spacing:1px;text-transform:uppercase">${dl}</span>` : ''}
    </div>
    <div class="det-name">${esc(w.name)}</div>
    <div class="det-prod">${esc(w.producer || t('unknown_producer'))}${w.country ? ' · ' + esc(w.country) : ''}</div>
    ${(() => {
      const dbMatch = getDbMatchForWine(w);
      if (dbMatch && dbMatch.classification) {
        return `<div class="det-classification">${esc(dbMatch.classification)}</div>`;
      }
      return '';
    })()}
    ${(!w.wishlist && (w.drink_from || w.drink_until)) ? `<div style="font-size:12px;color:var(--txt3);margin-bottom:18px">${t('drink_window', { from: w.drink_from || t('drink_now'), until: w.drink_until || t('drink_forever') })}</div>` : ''}
    <div class="det-facts">
      <div class="df"><div class="df-label">${t('field_vintage')}</div><div class="df-val">${w.vintage || t('nv')}</div></div>
      <div class="df"><div class="df-label">${t('field_quantity')}</div><div class="df-val" id="det-qty">${w.quantity}</div></div>
      <div class="df"><div class="df-label">${t('field_region')}</div><div class="df-val" style="font-size:14px;margin-top:4px;line-height:1.3">${esc(w.region || '—')}</div></div>
      <div class="df"><div class="df-label">${t('field_price_btl')}</div><div class="df-val" style="font-size:16px;margin-top:4px">${w.price ? APP.currency + ' ' + w.price : '—'}</div></div>
      ${w.store ? `<div class="df"><div class="df-label">Store</div><div class="df-val" style="font-size:13px;margin-top:4px">${esc(w.store)}</div></div>` : ''}
      ${w.purchaseDate ? `<div class="df"><div class="df-label">Purchased</div><div class="df-val" style="font-size:13px;margin-top:4px">${esc(w.purchaseDate)}</div></div>` : ''}
    </div>
    ${assignedSlot ? `<div class="det-loc det-slot" onclick="goSlot('${assignedSlot.id}')" title="Scan this slot">${ic('tag', 11)}<span>${esc(assignedSlot.label)}</span><span class="det-slot-arrow">→</span></div>` : ''}
    ${[w.varietal, w.country].filter(Boolean).length ? `
      <div class="det-tags">
        ${w.varietal ? `<span class="tag">${esc(w.varietal)}</span>` : ''}
        ${w.country  ? `<span class="tag">${esc(w.country)}</span>`  : ''}
        ${(w.tags || []).map(tag => `<span class="tag tag-user">${esc(tag)}</span>`).join('')}
      </div>` : (w.tags || []).length ? `<div class="det-tags">${(w.tags || []).map(tag => `<span class="tag tag-user">${esc(tag)}</span>`).join('')}</div>` : ''}
    ${w.notes ? `<div class="det-notes">${esc(w.notes)}</div>` : ''}
    ${(() => {
      const dbMatch = getDbMatchForWine(w);
      const hasPersonal = w.rating && w.rating > 0;
      const hasExternal = dbMatch && dbMatch.xRating != null;
      if (!hasPersonal && !hasExternal) return '';
      return `<div class="det-ratings">
        ${hasPersonal ? `
        <div class="det-stars">
          <span class="det-stars-label">${t('field_personal_rating')}</span>
          <span style="color:var(--gold);font-size:18px;letter-spacing:1px">
            ${'★'.repeat(w.rating)}<span style="opacity:0.18">${'★'.repeat(5 - w.rating)}</span>
          </span>
        </div>` : ''}
        ${hasExternal ? `
        <div class="det-stars det-stars-ext">
          <span class="det-stars-label">${t('community_rating')}</span>
          <span style="color:var(--txt2);font-size:16px;letter-spacing:1px">
            ${dbMatch.xRating.toFixed(1)}<span style="font-size:12px;color:var(--txt3)">/5</span>
          </span>
          <span style="color:var(--gold);font-size:14px;opacity:0.5;letter-spacing:1px">
            ${'★'.repeat(Math.round(dbMatch.xRating))}<span style="opacity:0.1">${'★'.repeat(5 - Math.round(dbMatch.xRating))}</span>
          </span>
        </div>` : ''}
      </div>`;
    })()}
    ${w.wishlist ? `
    <div class="det-actions">
      <button class="btn btn-prim" onclick="acquireWine('${w.id}')">${ic('wine', 13)} ${t('acquire_btn')}</button>
      <button class="btn" onclick="startEdit('${w.id}')">${ic('edit')} ${t('btn_edit')}</button>
      <button class="btn btn-danger" onclick="confirmDelete('${w.id}')">${ic('trash')} ${t('btn_delete')}</button>
    </div>` : `
    <div class="det-qty-row">
      <span class="qty-label">${t('field_quantity')}</span>
      <div class="qty-ctl">
        <button class="qb" onclick="adjustQty('${w.id}', -1)" ${w.quantity <= 0 ? 'disabled' : ''}>−</button>
        <span class="qv" id="qty-val">${w.quantity}</span>
        <button class="qb" onclick="adjustQty('${w.id}', 1)">+</button>
      </div>
      ${w.quantity > 0
        ? `<button class="btn btn-sm" onclick="consumeBottle('${w.id}')">${t('consume_btn')}</button>`
        : `<span style="font-size:12px;color:var(--txt3);margin-left:8px">${t('out_of_stock')}</span>`}
    </div>
    <div class="det-actions">
      <button class="btn" onclick="startEdit('${w.id}')">${ic('edit')} ${t('btn_edit_wine')}</button>
      <button class="btn btn-danger" onclick="confirmDelete('${w.id}')">${ic('trash')} ${t('btn_delete')}</button>
    </div>`}`;

  const historyCount = consumed.length === 1
    ? t('history_count', { n: 1 })
    : t('history_count_pl', { n: consumed.length });

  function _tastingFields(entry, wineId, idx) {
    const fields = [];
    if (entry.occasion) fields.push(`<span style="color:var(--txt2)">${t('tasting_occasion')}:</span> ${esc(entry.occasion)}`);
    if (entry.pairedWith) fields.push(`<span style="color:var(--txt2)">${t('tasting_paired')}:</span> ${esc(entry.pairedWith)}`);
    if (entry.appearance) fields.push(`<span style="color:var(--txt2)">${t('tasting_appearance')}:</span> ${esc(entry.appearance)}`);
    if (entry.nose) fields.push(`<span style="color:var(--txt2)">${t('tasting_nose')}:</span> ${esc(entry.nose)}`);
    if (entry.palate) fields.push(`<span style="color:var(--txt2)">${t('tasting_palate')}:</span> ${esc(entry.palate)}`);
    if (entry.finish) fields.push(`<span style="color:var(--txt2)">${t('tasting_finish')}:</span> ${esc(entry.finish)}`);
    if (entry.score != null) fields.push(`<span style="color:var(--gold);font-weight:600">${t('tasting_score')}:</span> ${entry.score}/100`);
    return fields.length ? `<div style="display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:6px;font-size:11px">${fields.map(f => `<span>${f}</span>`).join('')}</div>` : '';
  }

  function _tastingEditForm(entry, wineId, idx) {
    const formId = `tform-${wineId}-${idx}`;
    return `<div id="${formId}" class="hidden" style="margin-top:8px;padding:10px;background:var(--surf);border-radius:var(--r)">
      <div style="display:grid;gap:6px">
        <input class="finput" style="font-size:12px;padding:6px 10px" placeholder="${t('tasting_occasion')}" value="${esc(entry.occasion || '')}" id="${formId}-occasion">
        <input class="finput" style="font-size:12px;padding:6px 10px" placeholder="${t('tasting_paired')}" value="${esc(entry.pairedWith || '')}" id="${formId}-paired">
        <input class="finput" style="font-size:12px;padding:6px 10px" placeholder="${t('tasting_appearance')}" value="${esc(entry.appearance || '')}" id="${formId}-appearance">
        <input class="finput" style="font-size:12px;padding:6px 10px" placeholder="${t('tasting_nose')}" value="${esc(entry.nose || '')}" id="${formId}-nose">
        <input class="finput" style="font-size:12px;padding:6px 10px" placeholder="${t('tasting_palate')}" value="${esc(entry.palate || '')}" id="${formId}-palate">
        <input class="finput" style="font-size:12px;padding:6px 10px" placeholder="${t('tasting_finish')}" value="${esc(entry.finish || '')}" id="${formId}-finish">
        <input class="finput" style="font-size:12px;padding:6px 10px" placeholder="${t('tasting_score')}" type="number" min="0" max="100" value="${entry.score != null ? entry.score : ''}" id="${formId}-score">
        <textarea class="finput" style="font-size:12px;padding:6px 10px;min-height:50px;resize:vertical" placeholder="${t('history_no_note')}" id="${formId}-note">${esc(entry.note || '')}</textarea>
        <div style="display:flex;gap:6px;justify-content:flex-end">
          <button class="btn btn-sm" onclick="document.getElementById('${formId}').classList.add('hidden')">Cancel</button>
          <button class="btn btn-sm btn-prim" onclick="updateConsumeEntry('${wineId}', ${idx}, { occasion: document.getElementById('${formId}-occasion').value, pairedWith: document.getElementById('${formId}-paired').value, appearance: document.getElementById('${formId}-appearance').value, nose: document.getElementById('${formId}-nose').value, palate: document.getElementById('${formId}-palate').value, finish: document.getElementById('${formId}-finish').value, score: document.getElementById('${formId}-score').value, note: document.getElementById('${formId}-note').value })">${t('tasting_save')}</button>
        </div>
      </div>
    </div>`;
  }

  const historyTab = `
    ${consumed.length === 0
      ? `<div style="color:var(--txt3);font-size:13px;padding:24px 0;text-align:center">${t('history_empty')}</div>`
      : `<div style="font-size:12px;color:var(--txt3);margin-bottom:12px">${historyCount}</div>
        ${[...consumed].reverse().map((entry, revIdx) => {
          const idx = consumed.length - 1 - revIdx;
          const hasStructured = entry.occasion || entry.pairedWith || entry.appearance || entry.nose || entry.palate || entry.finish || entry.score != null;
          return `<div class="consume-entry">
            <div style="flex:1">
              <div style="font-size:13px;font-weight:500;color:var(--txt)">${esc(entry.date)}</div>
              ${entry.note ? `<div style="font-size:12px;color:var(--txt2);margin-top:2px">${esc(entry.note)}</div>` : `<div style="font-size:12px;color:var(--txt3);margin-top:2px">${t('history_no_note')}</div>`}
              ${_tastingFields(entry, w.id, idx)}
              ${_tastingEditForm(entry, w.id, idx)}
            </div>
            <div style="display:flex;gap:4px;flex-direction:column;align-items:flex-end">
              <button class="btn btn-sm" onclick="document.getElementById('tform-${w.id}-${idx}').classList.toggle('hidden')" title="${t('tasting_edit')}">${ic('edit', 11)}</button>
              <button class="btn btn-sm btn-danger" onclick="deleteConsumeEntry('${w.id}', ${idx})" title="${t('history_undo_title')}">${ic('trash', 11)}</button>
            </div>
          </div>`;
        }).join('')}`}`;

  const relatedTab = related.length === 0
    ? `<div style="color:var(--txt3);font-size:13px;padding:24px 0;text-align:center">${t('related_empty')}</div>`
    : `<div class="related-grid">${related.map(r => {
        const rwt = WT[r.color] || WT.red;
        return `<div class="related-card" onclick="openDetail('${r.id}')">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:6px">
            <span class="dot" style="background:${rwt.dot}"></span>
            <span style="font-size:11px;color:var(--txt3)">${esc(r.country || '')}</span>
          </div>
          <div style="font-size:13px;font-weight:600;color:var(--txt);margin-bottom:2px">${esc(r.name)}</div>
          <div style="font-size:11px;color:var(--txt2)">${esc(r.producer || '')}${r.vintage ? ' · ' + r.vintage : ''}</div>
          ${r.rating ? `<div style="color:var(--gold);font-size:11px;margin-top:4px">${'★'.repeat(r.rating)}</div>` : ''}
        </div>`;
      }).join('')}</div>`;

  const tabs = ['info', 'history', 'related'];
  const tabLabels = {
    info:    t('tab_detail_info'),
    history: t('tab_detail_history') + (consumed.length ? ` (${consumed.length})` : ''),
    related: t('tab_detail_related') + (related.length ? ` (${related.length})` : ''),
  };

  return `
  <div class="det-wrap">
    ${photoHeader}
    <div class="det-tabs">
      ${tabs.map(tab => `<button class="det-tab${detailTab === tab ? ' act' : ''}" onclick="setDetailTab('${tab}')">${tabLabels[tab]}</button>`).join('')}
    </div>
    ${detailTab === 'info' ? infoTab : detailTab === 'history' ? historyTab : relatedTab}
  </div>`;
}

// ── Add / Edit form — targeted live-update helpers ────────────────────────────

function updateFormDupWarning() {
  const f = appForm;
  const dupWine = !editId && f.name.trim().length > 2
    ? wines.find(x => x.name.toLowerCase() === f.name.trim().toLowerCase() && !x.wishlist)
    : null;
  const html = dupWine
    ? `${ic('x', 11)} Possible duplicate: <a href="#" onclick="openDetail('${dupWine.id}');return false">${esc(dupWine.name)}</a> already in cellar`
    : '';
  document.querySelectorAll('.dup-warning').forEach(el => {
    el.innerHTML = html;
    el.style.display = html ? '' : 'none';
  });
}

function updateFormDrinkHint() {
  const f = appForm;
  const status = f.vintage && (f.drink_from || f.drink_until) ? drinkStatus({
    vintage: +f.vintage, drink_from: f.drink_from ? +f.drink_from : null,
    drink_until: f.drink_until ? +f.drink_until : null, color: f.color
  }) : null;
  const el = document.querySelector('.drink-hint');
  if (!el) return;
  if (status && status !== 'none') {
    el.textContent = 'Currently: ' + status;
    el.style.color = HINT_COLORS[status] || 'var(--txt3)';
    el.style.display = '';
  } else {
    el.style.display = 'none';
  }
}

// ── Add / Edit form ───────────────────────────────────────────────────────────

function renderForm() {
  const f = appForm;
  const ratingLabel = f.rating
    ? (f.rating === 1 ? t('stars', { n:1 }) : t('stars_pl', { n:f.rating }))
    : t('not_rated');

  // Duplicate detection
  const dupWine = !editId && f.name.trim().length > 2
    ? wines.find(x => x.name.toLowerCase() === f.name.trim().toLowerCase() && !x.wishlist)
    : null;

  // Drink status hint
  const hintStatus = f.vintage && (f.drink_from || f.drink_until) ? drinkStatus({
    vintage: +f.vintage, drink_from: f.drink_from ? +f.drink_from : null,
    drink_until: f.drink_until ? +f.drink_until : null, color: f.color
  }) : null;

  // Existing tags for datalist autocomplete
  const existingTags = allTags();
  const existingSections = allSections();

  if (quickAdd) {
    return `
    <div class="form-wrap">
      <div class="form-type-toggle">
        <button type="button" class="type-btn${!f.wishlist ? ' act' : ''}" onclick="setFormType(false)">${ic('wine', 13)} ${t('form_type_cellar')}</button>
        <button type="button" class="type-btn${f.wishlist ? ' act' : ''}" onclick="setFormType(true)">${ic('bookmark', 13)} ${t('form_type_wishlist')}</button>
      </div>
      <div class="wine-lookup-row">
        <button type="button" class="btn btn-sec scan-label-btn" onclick="openLabelScanner()">
          ${ic('camera', 14)} ${t('scan_label') || 'Scan label'}
        </button>
        <div class="wine-search-wrap">
          <input id="wine-db-search" class="form-input wine-search-inp" type="text"
            placeholder="${t('search_wine_db') || 'Search wine database…'}"
            autocomplete="off"
            oninput="_handleWineSearch(this.value)"
            onfocus="_handleWineSearch(this.value)"
            onkeydown="if(event.key==='Escape'){document.getElementById('wine-suggestions').innerHTML='';}"
          >
          <div id="wine-suggestions" class="wine-suggestions"></div>
        </div>
      </div>
      ${_renderFormDbMatch(f)}
      <div class="dup-warning"${dupWine ? '' : ' style="display:none"'}>${dupWine ? `${ic('x', 11)} Possible duplicate: <a href="#" onclick="openDetail('${dupWine.id}');return false">${esc(dupWine.name)}</a> already in cellar` : ''}</div>
      <div class="form-grid">
        <div class="form-group"><label class="flabel">${t('field_wine_name')}</label><input class="form-input" value="${esc(f.name)}" oninput="appForm.name=this.value;updateFormDupWarning()" placeholder="${t('wine_name_placeholder')}" autofocus></div>
        <div class="form-group"><label class="flabel">${t('field_producer')}</label><input class="form-input" value="${esc(f.producer)}" oninput="appForm.producer=this.value" placeholder="${t('producer_placeholder')}"></div>
        <div class="form-group"><label class="flabel">${t('field_vintage_label')}</label><input class="form-input" type="number" min="1900" max="2030" value="${f.vintage || ''}" oninput="appForm.vintage=this.value" placeholder="${t('vintage_placeholder')}"></div>
        <div class="form-group"><label class="flabel">${t('field_quantity_label')}</label><input class="form-input" type="number" min="0" value="${f.quantity ?? 1}" oninput="appForm.quantity=this.value"></div>
        <div class="form-group fg-full">
          <label class="flabel">${t('field_color')}</label>
          <div class="color-picker">
            ${Object.entries(WT).map(([k, v]) =>
              `<button type="button" class="cp${f.color === k ? ' sel' : ''}"
                onclick="appForm.color='${k}';document.querySelectorAll('.cp').forEach(e=>e.classList.remove('sel'));this.classList.add('sel')">
                <span class="dot" style="background:${v.dot}"></span>${t('color_' + k)}
              </button>`
            ).join('')}
          </div>
        </div>
      </div>
      <div class="form-actions">
        <button class="btn" onclick="cancelForm()">${t('btn_cancel')}</button>
        <button class="btn btn-prim" onclick="submitForm()">${ic(f.wishlist ? 'bookmark' : 'plus')} ${f.wishlist ? t('btn_add_to_wishlist') : t('btn_add_to_cellar')}</button>
      </div>
    </div>`;
  }

  return `
  <div class="form-wrap">
    <div class="form-type-toggle">
      <button type="button" class="type-btn${!f.wishlist ? ' act' : ''}" onclick="setFormType(false)">
        ${ic('wine', 13)} ${t('form_type_cellar')}
      </button>
      <button type="button" class="type-btn${f.wishlist ? ' act' : ''}" onclick="setFormType(true)">
        ${ic('bookmark', 13)} ${t('form_type_wishlist')}
      </button>
    </div>
    <div class="wine-lookup-row">
      <button type="button" class="btn btn-sec scan-label-btn" onclick="openLabelScanner()">
        ${ic('camera', 14)} ${t('scan_label') || 'Scan label'}
      </button>
      <div class="wine-search-wrap">
        <input id="wine-db-search" class="form-input wine-search-inp" type="text"
          placeholder="${t('search_wine_db') || 'Search wine database…'}"
          autocomplete="off"
          oninput="_handleWineSearch(this.value)"
          onfocus="_handleWineSearch(this.value)"
          onkeydown="if(event.key==='Escape'){document.getElementById('wine-suggestions').innerHTML='';}"
        >
        <div id="wine-suggestions" class="wine-suggestions"></div>
      </div>
    </div>
    ${f.photo ? `
    <div class="form-photo-preview">
      <img src="${safePhotoUrl(f.photo) || ''}" alt="Label preview" class="label-preview-img">
      <button type="button" class="btn btn-sm" onclick="appForm.photo=null;render()">${t('remove') || 'Remove'}</button>
    </div>` : ''}
    ${_renderFormDbMatch(f)}
    <div class="dup-warning"${dupWine ? '' : ' style="display:none"'}>${dupWine ? `${ic('x', 11)} Possible duplicate: <a href="#" onclick="openDetail('${dupWine.id}');return false">${esc(dupWine.name)}</a> already in cellar` : ''}</div>
    <div class="form-grid">
      <div class="form-group"><label class="flabel">${t('field_wine_name')}</label><input class="form-input" value="${esc(f.name)}" oninput="appForm.name=this.value;updateFormDupWarning()" placeholder="${t('wine_name_placeholder')}" autofocus></div>
      <div class="form-group"><label class="flabel">${t('field_producer')}</label><input class="form-input" value="${esc(f.producer)}" oninput="appForm.producer=this.value" placeholder="${t('producer_placeholder')}"></div>
      <div class="form-group"><label class="flabel">${t('field_vintage_label')}</label><input class="form-input" type="number" min="1900" max="2030" value="${f.vintage || ''}" oninput="appForm.vintage=this.value;updateFormDrinkHint()" placeholder="${t('vintage_placeholder')}"></div>
      <div class="form-group"><label class="flabel">${t('field_varietal')}</label>
        <input class="form-input" value="${esc(f.varietal)}" oninput="appForm.varietal=this.value" placeholder="${t('varietal_placeholder')}" list="varietal-list">
        <datalist id="varietal-list">${allVarietals().map(v => `<option value="${esc(v)}">`).join('')}</datalist>
      </div>
      <div class="form-group"><label class="flabel">${t('field_region_label')}</label>
        <input class="form-input" value="${esc(f.region)}" oninput="appForm.region=this.value" placeholder="${t('region_placeholder')}" list="region-list">
        <datalist id="region-list">${allRegions().map(r => `<option value="${esc(r)}">`).join('')}</datalist>
      </div>
      <div class="form-group"><label class="flabel">${t('field_country')}</label>
        <input class="form-input" value="${esc(f.country)}" oninput="appForm.country=this.value" placeholder="${t('country_placeholder')}" list="country-list">
        <datalist id="country-list">${allCountries().map(c => `<option value="${esc(c)}">`).join('')}</datalist>
      </div>
      <div class="form-group fg-full">
        <label class="flabel">${t('field_color')}</label>
        <div class="color-picker">
          ${Object.entries(WT).map(([k, v]) =>
            `<button type="button" class="cp${f.color === k ? ' sel' : ''}"
              onclick="appForm.color='${k}';document.querySelectorAll('.cp').forEach(e=>e.classList.remove('sel'));this.classList.add('sel');renderContent()">
              <span class="dot" style="background:${v.dot}"></span>${t('color_' + k)}
            </button>`
          ).join('')}
        </div>
      </div>
      <div class="form-group"><label class="flabel">${t('field_quantity_label')}</label><input class="form-input" type="number" min="0" value="${f.quantity ?? 1}" oninput="appForm.quantity=this.value"></div>
      <div class="form-group"><label class="flabel">${t('field_price_label', { currency: APP.currency })}</label><input class="form-input" type="number" min="0" value="${f.price || ''}" oninput="appForm.price=this.value" placeholder="e.g. 45"></div>
      <div class="form-group"><label class="flabel">${t('field_location')}</label><input class="form-input" value="${esc(f.location)}" oninput="appForm.location=this.value" placeholder="${t('location_placeholder')}"></div>
      <div class="form-group">
        <label class="flabel">${t('field_section')}</label>
        <input class="form-input" value="${esc(f.section || '')}" oninput="appForm.section=this.value" placeholder="e.g. Everyday, Special Occasion" list="section-list">
        <datalist id="section-list">${existingSections.map(s => `<option value="${esc(s)}">`).join('')}</datalist>
      </div>
      <div class="form-group">
        <label class="flabel">${ic('pin', 11)} ${t('field_rack_slot')}</label>
        ${slots.length === 0
          ? `<div style="font-size:12px;color:var(--txt3);padding:8px 0">${t('slots_none_hint')} <a href="#" onclick="go('rack');return false" style="color:var(--txt2)">${t('slots_none_link')}</a></div>`
          : `<select class="form-input" onchange="appForm.slotId=this.value||null">
              <option value="">— No slot —</option>
              ${slots.map(s => {
                const occupant = s.wineId && s.wineId !== (editId || '') ? wines.find(w => w.id === s.wineId) : null;
                return `<option value="${s.id}" ${f.slotId === s.id ? 'selected' : ''}>${esc(s.label)}${occupant ? ' (occupied by ' + esc(occupant.name) + ')' : ''}</option>`;
              }).join('')}
            </select>`}
      </div>
      <div class="form-group"><label class="flabel">${t('field_drink_from')}</label><input class="form-input" type="number" min="1990" max="2100" value="${f.drink_from || ''}" oninput="appForm.drink_from=this.value;updateFormDrinkHint()" placeholder="e.g. 2025"></div>
      <div class="form-group">
        <label class="flabel">${t('field_drink_until')}</label>
        <input class="form-input" type="number" min="1990" max="2100" value="${f.drink_until || ''}" oninput="appForm.drink_until=this.value;updateFormDrinkHint()" placeholder="e.g. 2035">
        <div class="drink-hint"${hintStatus && hintStatus !== 'none' ? ` style="color:${HINT_COLORS[hintStatus] || 'var(--txt3)'}"` : ' style="display:none"'}>${hintStatus && hintStatus !== 'none' ? `Currently: ${hintStatus}` : ''}</div>
      </div>
      <div class="form-group"><label class="flabel">${t('field_purchase_date')}</label><input class="form-input" type="date" value="${esc(f.purchaseDate || '')}" oninput="appForm.purchaseDate=this.value"></div>
      <div class="form-group"><label class="flabel">${t('field_store')}</label><input class="form-input" value="${esc(f.store || '')}" oninput="appForm.store=this.value" placeholder="e.g. Vinothek, Wine Direct"></div>
      <div class="form-group fg-full">
        <label class="flabel">${t('field_personal_rating')}</label>
        <div class="star-rating-input" id="star-input">
          ${[1,2,3,4,5].map(n =>
            `<button type="button" class="sri${f.rating >= n ? ' on' : ''}" onclick="setRating(${n})">★</button>`
          ).join('')}
          <span class="sri-label" id="rating-label">${ratingLabel}</span>
          ${f.rating ? `<button type="button" onclick="setRating(0)" style="font-size:11px;color:var(--txt3);background:none;border:none;cursor:pointer;margin-left:4px">${t('clear')}</button>` : ''}
        </div>
      </div>
      <div class="form-group fg-full">
        <label class="flabel">${ic('tag', 11)} Tags</label>
        <div class="tag-input-wrap">
          ${(f.tags || []).map(tag => `<span class="tag-chip">${esc(tag)} <button type="button" data-tag="${esc(tag)}" onclick="removeTagFromForm(this.dataset.tag)" class="tag-chip-rm">×</button></span>`).join('')}
          <input class="tag-input" placeholder="Add tag…" list="tag-list"
            onkeydown="if(event.key==='Enter'||event.key===','||event.key===' '){event.preventDefault();addTagToForm(this.value);this.value='';}"
            onblur="if(this.value.trim()){addTagToForm(this.value);this.value='';}">
          <datalist id="tag-list">${existingTags.map(tag => `<option value="${esc(tag)}">`).join('')}</datalist>
        </div>
      </div>
      <div class="form-group fg-full">
        <label class="flabel">${t('field_notes')}</label>
        <textarea class="form-textarea" oninput="appForm.notes=this.value" placeholder="${t('notes_placeholder')}">${esc(f.notes)}</textarea>
      </div>
    </div>
    <div class="form-actions">
      <button class="btn" onclick="cancelForm()">${t('btn_cancel')}</button>
      <button class="btn btn-prim" onclick="submitForm()">${ic(f.wishlist ? 'bookmark' : 'plus')} ${editId ? t('btn_save') : (f.wishlist ? t('btn_add_to_wishlist') : t('btn_add_to_cellar'))}</button>
    </div>
  </div>`;
}

// ── Statistics ────────────────────────────────────────────────────────────────

function renderStats() {
  const tot = totalBottles(), cc = colorCounts();
  const cellarWines = wines.filter(w => !w.wishlist);
  const countries = [...cellarWines.reduce((m, w) => {
    if (w.country) m.set(w.country, (m.get(w.country) || 0) + w.quantity);
    return m;
  }, new Map())].sort((a,b) => b[1]-a[1]).slice(0, 8);

  const vintageGroups = cellarWines.filter(w=>w.vintage).reduce((acc, w) => {
    const d = Math.floor(w.vintage / 10) * 10;
    acc[d] = (acc[d] || 0) + w.quantity;
    return acc;
  }, {});
  const vgs    = Object.entries(vintageGroups).sort((a,b) => +a[0] - +b[0]);
  const maxVG  = Math.max(...vgs.map(x => x[1]), 1);
  const ready  = cellarWines.filter(w => drinkStatus(w) === 'ready').sort((a,b) => b.quantity - a.quantity);
  const totalConsumed = cellarWines.reduce((s, w) => s + (w.consumed || []).length, 0);

  // Varietals
  const varietalMap = cellarWines.reduce((m, w) => {
    if (w.varietal) m.set(w.varietal, (m.get(w.varietal) || 0) + w.quantity);
    return m;
  }, new Map());
  const varietals = [...varietalMap].sort((a,b) => b[1]-a[1]).slice(0, 8);
  const maxVarietal = Math.max(...varietals.map(x => x[1]), 1);

  // Drink window breakdown
  const drinkBreakdown = { aging: 0, ready: 0, peak: 0, none: 0 };
  cellarWines.forEach(w => { drinkBreakdown[drinkStatus(w)] = (drinkBreakdown[drinkStatus(w)] || 0) + w.quantity; });
  const drinkColors = { aging:'var(--amber)', ready:'var(--green)', peak:'var(--red)', none:'var(--surf3)' };

  const pv = portfolioValue();
  const pvStr = pv > 0 ? (pv >= 1000 ? (pv/1000).toFixed(1)+'k' : Math.round(pv).toString()) : '—';

  return `
  <div class="sg" style="grid-template-columns:repeat(4,1fr)">
    <div class="sc"><div class="sc-label">${t('stat_unique')}</div><div class="sc-val">${cellarWines.length}</div><div class="sc-unit">${t('stat_unique_unit')}</div></div>
    <div class="sc"><div class="sc-label">${t('stat_bottles')}</div><div class="sc-val">${tot}</div><div class="sc-unit">${t('stat_bottles_unit')}</div></div>
    <div class="sc"><div class="sc-label">${t('stat_consumed')}</div><div class="sc-val">${totalConsumed}</div><div class="sc-unit">${t('stat_consumed_unit')}</div></div>
    <div class="sc"><div class="sc-label">Portfolio</div><div class="sc-val">${pvStr}</div><div class="sc-unit">${APP.currency}</div></div>
  </div>
  <div class="stats-grid">
    <div class="chart-card">
      <div class="chart-title">${t('chart_by_color')}</div>
      ${Object.entries(WT).map(([k, v]) => {
        const cnt = cc[k] || 0, pct = tot ? Math.round(cnt/tot*100) : 0;
        return `<div class="bar-row"><span class="bar-label bar-label-w" style="display:flex;align-items:center;gap:5px"><span class="dot" style="background:${v.dot}"></span>${t('color_' + k)}</span><div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${v.dot}"></div></div><span class="bar-count">${cnt}</span></div>`;
      }).join('')}
    </div>
    <div class="chart-card">
      <div class="chart-title">${t('chart_by_country')}</div>
      ${countries.length ? countries.map(([c, n]) => {
        const pct = tot ? Math.round(n/tot*100) : 0;
        return `<div class="bar-row"><span class="bar-label" style="width:100px;flex-shrink:0">${esc(c)}</span><div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:var(--txt2)"></div></div><span class="bar-count">${n}</span></div>`;
      }).join('') : `<div style="color:var(--txt3);font-size:12.5px">${t('no_data')}</div>`}
    </div>
    <div class="chart-card">
      <div class="chart-title">${t('chart_by_decade')}</div>
      ${vgs.length ? vgs.map(([d, n]) => {
        const pct = Math.round(n / maxVG * 100);
        return `<div class="bar-row"><span class="bar-label" style="width:60px;flex-shrink:0">${d}s</span><div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:var(--gold);opacity:0.7"></div></div><span class="bar-count">${n}</span></div>`;
      }).join('') : `<div style="color:var(--txt3);font-size:12.5px">${t('no_vintage_data')}</div>`}
    </div>
    <div class="chart-card">
      <div class="chart-title">${t('chart_ready')}</div>
      ${ready.length ? ready.slice(0, 6).map(w =>
        `<div class="recent-row" onclick="openDetail('${w.id}')"><div><div class="rr-name" style="font-size:14px">${esc(w.name)}</div><div class="rr-sub">${esc(w.producer || '')}${w.vintage ? ' · '+w.vintage : ''}</div></div><span class="qty-pill">${w.quantity} btl</span></div>`
      ).join('') : `<div style="color:var(--txt3);font-size:12.5px;padding:8px 0">${t('no_wines_window')}</div>`}
    </div>
    ${varietals.length ? `
    <div class="chart-card">
      <div class="chart-title">${t('chart_varietals')}</div>
      ${varietals.map(([v, n]) => {
        const pct = Math.round(n / maxVarietal * 100);
        return `<div class="bar-row"><span class="bar-label" style="width:120px;flex-shrink:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(v)}</span><div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:var(--txt2);opacity:0.6"></div></div><span class="bar-count">${n}</span></div>`;
      }).join('')}
    </div>` : ''}
    <div class="chart-card">
      <div class="chart-title">${t('chart_drink_window')}</div>
      ${Object.entries(drinkBreakdown).filter(([k]) => k !== 'none').map(([k, n]) => {
        const pct = tot ? Math.round(n/tot*100) : 0;
        return `<div class="bar-row"><span class="bar-label" style="width:60px;flex-shrink:0;text-transform:capitalize">${k}</span><div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${drinkColors[k]}"></div></div><span class="bar-count">${n}</span></div>`;
      }).join('')}
    </div>
    ${(() => {
      const consumption = consumptionByMonth();
      const maxCons = Math.max(...consumption.map(c => c.count), 1);
      return `<div class="chart-card">
        <div class="chart-title">${t('chart_consumption')}</div>
        ${consumption.some(c => c.count) ? consumption.map(c => {
          const pct = Math.round(c.count / maxCons * 100);
          return `<div class="bar-row"><span class="bar-label" style="width:60px;flex-shrink:0;font-size:11px">${c.label}</span><div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:var(--green);opacity:0.7"></div></div><span class="bar-count">${c.count}</span></div>`;
        }).join('') : `<div style="color:var(--txt3);font-size:12.5px">${t('no_data')}</div>`}
      </div>`;
    })()}
    ${(() => {
      const consumed = consumedByColor();
      const consumedTot = Object.values(consumed).reduce((a, b) => a + b, 0);
      return `<div class="chart-card">
        <div class="chart-title">${t('chart_consumed_color')}</div>
        ${consumedTot ? Object.entries(WT).map(([k, v]) => {
          const cnt = consumed[k] || 0;
          const pct = Math.round(cnt / consumedTot * 100);
          return `<div class="bar-row"><span class="bar-label bar-label-w" style="display:flex;align-items:center;gap:5px"><span class="dot" style="background:${v.dot}"></span>${t('color_' + k)}</span><div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:${v.dot}"></div></div><span class="bar-count">${cnt}</span></div>`;
        }).join('') : `<div style="color:var(--txt3);font-size:12.5px">${t('no_data')}</div>`}
      </div>`;
    })()}
    ${(() => {
      const spend = spendByMonth();
      const maxSpend = Math.max(...spend.map(([,v]) => v), 1);
      return `<div class="chart-card">
        <div class="chart-title">${t('chart_spend')}</div>
        ${spend.length ? spend.map(([m, v]) => {
          const pct = Math.round(v / maxSpend * 100);
          return `<div class="bar-row"><span class="bar-label" style="width:60px;flex-shrink:0;font-size:11px">${m}</span><div class="bar-track"><div class="bar-fill" style="width:${pct}%;background:var(--gold);opacity:0.7"></div></div><span class="bar-count">${Math.round(v)}</span></div>`;
        }).join('') : `<div style="color:var(--txt3);font-size:12.5px">${t('no_data')}</div>`}
      </div>`;
    })()}
  </div>`;
}

// ── Settings ──────────────────────────────────────────────────────────────────

function renderSettings() {
  const synced  = fbConfigured();
  const admin   = isAdmin();
  const inSetup = !hasHardcodedPw();

  const langSection = `
    <div class="settings-section">
      <div class="settings-section-title">${t('sect_language')}</div>
      <div class="settings-row">
        <div class="settings-row-left">
          <div class="settings-row-label">${t('lang_label')}</div>
          <div class="settings-row-sub">${t('lang_sub')}</div>
        </div>
        <div style="display:flex;gap:4px">
          <button class="lang-btn${currentLang==='en'?' act':''}" data-lang="en" onclick="setLang('en')">EN</button>
          <button class="lang-btn${currentLang==='de'?' act':''}" data-lang="de" onclick="setLang('de')">DE</button>
        </div>
      </div>
      <div class="settings-row">
        <div class="settings-row-left">
          <div class="settings-row-label">${t('appearance_label')}</div>
          <div class="settings-row-sub">${appTheme === 'system' ? t('system_mode', { mode: getEffectiveTheme() === 'dark' ? t('dark_mode') : t('light_mode') }) : (appTheme === 'dark' ? t('dark_mode') : t('light_mode'))}</div>
        </div>
        <div style="display:flex;gap:6px">
          <button class="btn btn-ghost${appTheme === 'dark' ? ' act' : ''}" onclick="setTheme('dark')" title="${t('dark_mode')}">${ic('moon', 14)}</button>
          <button class="btn btn-ghost${appTheme === 'light' ? ' act' : ''}" onclick="setTheme('light')" title="${t('light_mode')}">${ic('sun', 14)}</button>
          <button class="btn btn-ghost${appTheme === 'system' ? ' act' : ''}" onclick="setTheme('system')" title="${t('system_mode', { mode: getEffectiveTheme() === 'dark' ? t('dark_mode') : t('light_mode') })}">Auto</button>
        </div>
      </div>
    </div>`;

  if (!admin) {
    // ── Regular user: minimal, clean settings
    return `
    <div class="settings-wrap">
      ${langSection}
      <div class="settings-section">
        <div class="settings-section-title">${ic('download', 12)} ${t('sect_export')}</div>
        <div class="settings-row">
          <div class="settings-row-left">
            <div class="settings-row-label">${t('export_json_label')}</div>
            <div class="settings-row-sub">${t('export_json_sub')}</div>
          </div>
          <button class="btn" onclick="exportData()">${ic('download')} ${t('btn_export')}</button>
        </div>
        <div class="settings-row">
          <div class="settings-row-left">
            <div class="settings-row-label">${t('export_csv_label')}</div>
            <div class="settings-row-sub">${t('export_csv_sub')}</div>
          </div>
          <button class="btn" onclick="exportCSV()">${ic('download')} ${t('btn_export')}</button>
        </div>
      </div>
      <div class="settings-section">
        <div class="settings-section-title">${ic('lock', 12)} ${t('sect_session')}</div>
        <div class="settings-row">
          <div class="settings-row-left">
            <div class="settings-row-label">${t('lock_label')}</div>
            <div class="settings-row-sub">${t('lock_sub')}</div>
          </div>
          <button class="btn btn-danger" onclick="logout()">${ic('lock')} ${t('btn_lock')}</button>
        </div>
      </div>
    </div>`;
  }

  // ── Admin settings: full control panel
  return `
  <div class="settings-wrap">

    ${langSection}

    ${inSetup ? `
    <div class="settings-section" style="border-color:rgba(201,168,76,0.4)">
      <div class="settings-section-title" style="color:var(--gold)">${ic('shield', 12)} ${t('setup_required_title')}</div>
      <div class="settings-row">
        <div class="settings-row-left">
          <div class="settings-row-label">${t('setup_required_label')}</div>
          <div class="settings-row-sub">${t('setup_required_sub')}</div>
        </div>
      </div>
    </div>` : ''}

    <div class="settings-section">
      <div class="settings-section-title">${ic('cloud', 12)} ${t('sect_sync')}</div>
      ${synced ? `
        <div class="settings-row">
          <div class="settings-row-left">
            <div class="settings-row-label" style="display:flex;align-items:center;gap:8px">
              <span class="sync-dot synced" style="position:static;display:inline-block"></span>
              ${t('sync_connected_label')}
            </div>
            <div class="settings-row-sub">${t('sync_connected_sub')}</div>
          </div>
          <button class="btn btn-sm" onclick="syncToFirestore()">${t('btn_sync_now')}</button>
        </div>
      ` : `
        <div class="settings-row">
          <div class="settings-row-left">
            <div class="settings-row-label" style="display:flex;align-items:center;gap:8px">
              <span class="sync-dot local" style="position:static;display:inline-block"></span>
              ${t('sync_not_configured_label')}
            </div>
            <div class="settings-row-sub">${t('sync_not_configured_sub')}</div>
          </div>
        </div>
        <div class="info-box">
          <strong>${t('sync_setup_title')}</strong>
          <div class="step-grid" style="margin-top:10px">
            <span class="step-n">1</span><span>${t('sync_step1')}</span>
            <span class="step-n">2</span><span>${t('sync_step2')}</span>
            <span class="step-n">3</span><span>${t('sync_step3')}</span>
            <span class="step-n">4</span><span>${t('sync_step4')}</span>
          </div>
        </div>
      `}
    </div>

    <div class="settings-section">
      <div class="settings-section-title">${ic('shield', 12)} ${t('sect_security')}</div>
      <div class="settings-row">
        <div class="settings-row-left">
          <div class="settings-row-label" style="display:flex;align-items:center;gap:7px">
            <span style="width:7px;height:7px;border-radius:50%;background:${hasHardcodedPw()?'var(--green)':'var(--amber)'};display:inline-block"></span>
            ${hasHardcodedPw() ? t('pw_locked_label') : t('pw_bootstrap_label')}
          </div>
          <div class="settings-row-sub">
            ${hasHardcodedPw() ? t('pw_locked_sub') : t('pw_bootstrap_sub')}
          </div>
        </div>
      </div>
      <div class="pw-form">
        <div class="settings-row-label" style="padding:0 0 10px">${t('gen_hash_title')}</div>
        <div style="display:flex;gap:8px;align-items:center">
          <div class="pw-wrap" style="flex:1">
            <input type="password" class="finput pw-input" id="hash-gen-input" placeholder="${t('gen_hash_placeholder')}" oninput="generateHash()">
            <button class="pw-toggle" onclick="togglePw('hash-gen-input',this)" type="button">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
            </button>
          </div>
        </div>
        <div id="hash-gen-output" style="font-size:12px;color:var(--txt2);min-height:18px;margin-top:6px"></div>
        <div style="font-size:11px;color:var(--txt3);margin-top:4px">${t('gen_hash_note')}</div>
      </div>
      <div class="pw-form" style="border-top:1px solid var(--bdr)">
        <div class="settings-row-label" style="padding:0 0 10px">${t('change_pw_title')}</div>
        <div class="fgrp"><label class="flabel">${t('cpw_current_placeholder')}</label><input class="finput" type="password" id="cpw-cur" placeholder="${t('cpw_current_placeholder')}" style="margin-top:6px"></div>
        <div class="fgrp"><label class="flabel">${t('cpw_new_placeholder')}</label><input class="finput" type="password" id="cpw-new1" placeholder="${t('cpw_new_placeholder')}" style="margin-top:6px"></div>
        <div class="fgrp"><label class="flabel">${t('cpw_confirm_placeholder')}</label><input class="finput" type="password" id="cpw-new2" placeholder="${t('cpw_confirm_placeholder')}" style="margin-top:6px"></div>
        <div class="auth-err" id="cpw-err" style="text-align:left"></div>
        <div style="display:flex;justify-content:flex-end"><button class="btn btn-sm btn-prim" onclick="changePassword()">${t('btn_gen_hash')}</button></div>
      </div>
      <div class="settings-row" style="border-top:1px solid var(--bdr)">
        <div class="settings-row-left">
          <div class="settings-row-label">${t('lock_label')}</div>
          <div class="settings-row-sub">${t('lock_sub')}</div>
        </div>
        <button class="btn btn-danger" onclick="logout()">${ic('lock')} ${t('btn_lock')}</button>
      </div>
    </div>

    <div class="settings-section">
      <div class="settings-section-title">${ic('camera', 12)} ${t('sect_wine_scan') || 'Wine Scan'}</div>
      <div class="settings-row">
        <div class="settings-row-left">
          <div class="settings-row-label">${t('ocr_enable_label')}</div>
          <div class="settings-row-sub">${t('ocr_enable_sub')}</div>
        </div>
        <button class="btn btn-sm${localStorage.getItem('cave_ocr_enabled') === '1' ? ' btn-prim' : ''}" onclick="localStorage.setItem('cave_ocr_enabled', localStorage.getItem('cave_ocr_enabled')==='1'?'0':'1');render()">
          ${localStorage.getItem('cave_ocr_enabled') === '1' ? (t('enabled') || 'Enabled') : (t('disabled') || 'Disabled')}
        </button>
      </div>
    </div>

    <div class="settings-section">
      <div class="settings-section-title">${t('sect_data')}</div>
      <div class="settings-row"><div class="settings-row-left"><div class="settings-row-label">${t('export_json_label')}</div><div class="settings-row-sub">${t('export_json_sub')}</div></div><button class="btn" onclick="exportData()">${ic('download')} ${t('btn_export')}</button></div>
      <div class="settings-row"><div class="settings-row-left"><div class="settings-row-label">${t('export_csv_label')}</div><div class="settings-row-sub">${t('export_csv_sub')}</div></div><button class="btn" onclick="exportCSV()">${ic('download')} ${t('btn_export')}</button></div>
      <div class="settings-row"><div class="settings-row-left"><div class="settings-row-label">${t('import_json_label')}</div><div class="settings-row-sub">${t('import_json_sub')}</div></div><button class="btn" onclick="importData()">${ic('upload')} ${t('btn_import')}</button></div>
      <div class="settings-row"><div class="settings-row-left"><div class="settings-row-label">${t('reset_label')}</div><div class="settings-row-sub">${t('reset_sub')}</div></div><button class="btn btn-danger" onclick="resetData()">${ic('trash')} ${t('btn_clear')}</button></div>
    </div>

    <div class="settings-section">
      <div class="settings-section-title">${ic('tag', 12)} ${t('rack_title')}</div>
      <div class="settings-row">
        <div class="settings-row-left">
          <div class="settings-row-label">${t('rack_title')}</div>
          <div class="settings-row-sub">${slots.length === 1 ? t('rack_header_sub', { n: slots.length }) : t('rack_header_sub_pl', { n: slots.length })} ${t('rack_tags_sub')}</div>
        </div>
        <button class="btn btn-prim" onclick="go('rack')">${ic('tag')} ${t('btn_manage_tags')}</button>
      </div>
    </div>

    <div class="settings-section">
      <div class="settings-section-title">${t('sect_about')}</div>
      <div class="settings-row">
        <div class="settings-row-left">
          <div class="settings-row-label">${APP.name}${APP.version ? ` <span style="font-size:11px;font-weight:400;color:var(--txt3)">v${APP.version}</span>` : ''}</div>
          <div class="settings-row-sub">${t('about_sub')}<br>${t('about_config')}</div>
        </div>
      </div>
    </div>

  </div>`;
}

// ── Rack tag management (admin) ───────────────────────────────────────────────

function renderRack() {
  const slotUrl = (s) => window.location.origin + window.location.pathname + '?slot=' + s.id;

  const addRow = rackBatchMode
    ? `<div class="rack-batch-box">
        <textarea id="batch-slot-inp" class="form-input rack-batch-ta" placeholder="One slot label per line&#10;e.g.&#10;Rack A · Shelf 1 · Slot 1&#10;Rack A · Shelf 1 · Slot 2&#10;Rack A · Shelf 2 · Slot 1" rows="6" autofocus></textarea>
        <div class="rack-batch-actions">
          <button class="btn btn-prim" onclick="createSlotsFromText()">${ic('plus')} Create slots</button>
          <button class="btn btn-ghost" onclick="toggleRackBatchMode()">Cancel</button>
        </div>
      </div>`
    : `<div class="rack-add-row">
        <input id="new-slot-inp" class="form-input" style="flex:1" placeholder="e.g. Rack A · Shelf 2 · Slot 4" onkeydown="if(event.key==='Enter'){createSlot(this.value);this.value='';}">
        <button class="btn btn-prim" onclick="createSlot(document.getElementById('new-slot-inp').value);document.getElementById('new-slot-inp').value=''">
          ${ic('plus')} Add slot
        </button>
        <button class="btn btn-ghost" onclick="toggleRackBatchMode()" title="Add multiple slots at once">Batch add</button>
      </div>`;

  return `
  <div class="rack-wrap">
    ${addRow}
    ${slots.length === 0
      ? `<div class="empty"><div class="empty-icon" style="width:40px;height:40px">${ICONS.tag}</div>
          <div class="empty-t">No slots yet</div>
          <div class="empty-s">Add a slot label above to generate a printable QR tag.<br>Stick the tags to your rack, then bind wines to slots when adding them.</div>
        </div>`
      : `<div class="rack-grid print-rack">
          ${slots.map(s => {
            const wine = s.wineId ? wines.find(w => w.id === s.wineId) : null;
            const url  = slotUrl(s);
            return `
            <div class="rack-tag" id="tag-${esc(s.id)}">
              <div class="rt-qr" data-qr-url="${esc(url)}"></div>
              <div class="rt-label">${esc(s.label)}</div>
              <div class="rt-actions no-print">
                ${wine
                  ? `<button class="btn btn-sm" onclick="openDetail('${wine.id}')" title="View wine">${ic('wine', 11)} View</button>
                     <button class="btn btn-sm" onclick="unassignSlot('${s.id}')" title="Remove wine from slot">${ic('x', 11)} Unassign</button>`
                  : `<select class="slt rt-select" onchange="if(this.value){assignSlotFromAdmin(this.value,'${s.id}');this.value=''}">
                      <option value="">Assign wine…</option>
                      ${wines.filter(w => !w.wishlist)
                        .sort((a, b) => a.name.localeCompare(b.name))
                        .map(w => `<option value="${w.id}">${esc(w.name)}${w.vintage ? ' ' + w.vintage : ''}</option>`)
                        .join('')}
                    </select>`}
                <button class="btn btn-sm" onclick="if(confirm('Delete slot?'))deleteSlot('${s.id}')" title="Delete slot">${ic('trash', 11)}</button>
              </div>
            </div>`;
          }).join('')}
        </div>`}
  </div>`;
}

// ── Slot lookup (scanned QR) ──────────────────────────────────────────────────

function renderSlotLookup() {
  const s = slots.find(x => x.id === selectedSlot);
  if (!s) {
    return `<div class="empty">
      <div class="empty-icon">${ICONS.tag}</div>
      <div class="empty-t">Slot not found</div>
      <div class="empty-s">This QR code doesn't match any slot in your cellar.</div>
      <button class="btn" onclick="go('dashboard')" style="margin-top:16px">Go to dashboard</button>
    </div>`;
  }
  const wine = s.wineId ? wines.find(w => w.id === s.wineId) : null;
  const wt   = wine ? (WT[wine.color] || WT.red) : null;
  const dl   = wine ? drinkLabel(wine) : null;

  return `
  <div class="det-wrap">
    <div class="slot-lookup-header">
      <div class="sl-icon">${ICONS.tag}</div>
      <div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.5px;color:var(--txt3);margin-bottom:4px">Rack slot</div>
        <div style="font-size:20px;font-family:var(--serif);font-weight:500">${esc(s.label)}</div>
      </div>
    </div>
    ${wine ? `
      <div class="slot-wine-card" onclick="openDetail('${wine.id}')">
        ${safePhotoUrl(wine.photo) ? `<div class="slot-wine-photo" style="background-image:url('${safePhotoUrl(wine.photo)}')"></div>` : ''}
        <div class="slot-wine-body">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px;flex-wrap:wrap">
            <span class="det-badge" style="background:${wt.bg};color:${wt.tc}"><span class="dot" style="background:${wt.dot}"></span>${t('color_' + wine.color)}</span>
            ${dl ? `<span class="wc-status ${drinkClass(wine)}" style="padding:4px 11px;border-radius:20px;font-size:9px;font-weight:600;letter-spacing:1px;text-transform:uppercase">${dl}</span>` : ''}
          </div>
          <div style="font-size:22px;font-family:var(--serif);font-weight:500;margin-bottom:4px;color:var(--txt)">${esc(wine.name)}</div>
          <div style="font-size:14px;color:var(--txt2);margin-bottom:12px">${esc(wine.producer || '')}${wine.country ? ' · ' + esc(wine.country) : ''}</div>
          <div class="det-facts" style="margin-bottom:12px">
            <div class="df"><div class="df-label">Vintage</div><div class="df-val">${wine.vintage || t('nv')}</div></div>
            <div class="df"><div class="df-label">In cellar</div><div class="df-val">${wine.quantity} btl</div></div>
            ${wine.region ? `<div class="df"><div class="df-label">Region</div><div class="df-val" style="font-size:13px;margin-top:3px">${esc(wine.region)}</div></div>` : ''}
          </div>
          ${wine.rating ? `<div style="color:var(--gold);font-size:18px;letter-spacing:1px;margin-bottom:10px">${'★'.repeat(wine.rating)}<span style="opacity:0.18">${'★'.repeat(5-wine.rating)}</span></div>` : ''}
          ${wine.notes ? `<div style="font-size:13px;color:var(--txt2);font-style:italic;margin-bottom:12px">"${esc(wine.notes)}"</div>` : ''}
          <div style="font-size:12px;color:var(--txt3)">Tap anywhere to open full details</div>
        </div>
      </div>
    ` : `
      <div class="empty" style="margin-top:0;padding-top:32px">
        <div class="empty-icon">${ICONS.wine}</div>
        <div class="empty-t">Slot is empty</div>
        <div class="empty-s">No wine is currently assigned to this slot.</div>
        ${isAdmin() ? `<button class="btn btn-prim" onclick="go('rack')" style="margin-top:16px">${ic('tag')} Manage rack tags</button>` : ''}
      </div>
    `}
  </div>`;
}
