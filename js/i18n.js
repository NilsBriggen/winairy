// ════════════════════════════════════════════════════════════════════════════
//  i18n.js — English / German translations
//  Load order: immediately after config.js, before all other app scripts.
// ════════════════════════════════════════════════════════════════════════════

let currentLang = localStorage.getItem('cave_lang') || 'en';
document.documentElement.lang = currentLang;

/** Switch language, persist choice, and refresh all UI. */
function setLang(lang) {
  currentLang = lang;
  document.documentElement.lang = currentLang;
  localStorage.setItem('cave_lang', lang);
  translateUI();
  if (typeof render === 'function') render();
}

/**
 * Look up a translation key. Supports simple {var} interpolation.
 *   t('toast_consumed', { name: 'Barolo' })
 */
function t(key, vars = {}) {
  const dict = STRINGS[currentLang] || STRINGS.en;
  let s = (dict[key] !== undefined ? dict[key] : (STRINGS.en[key] !== undefined ? STRINGS.en[key] : key));
  for (const [k, v] of Object.entries(vars)) {
    s = s.replaceAll(`{${k}}`, v);
  }
  return s;
}

/**
 * Patch static HTML elements that aren't re-rendered by render().
 * Called once on load and again after each setLang().
 */
function translateUI() {
  const set = (id, key) => { const el = document.getElementById(id); if (el) el.textContent = t(key); };
  const attr = (id, attr, key) => { const el = document.getElementById(id); if (el) el.setAttribute(attr, t(key)); };

  // Auth — shared
  set('auth-sub',           'app_sub');

  // Auth — setup screen
  set('auth-setup-title',   'setup_title');
  set('auth-setup-desc',    'setup_desc');
  set('setup-pw1-label',    'setup_pw_label');
  set('setup-pw2-label',    'setup_confirm_label');
  set('setup-btn',          'setup_btn');
  attr('setup-pw1',         'placeholder', 'setup_pw_placeholder');
  attr('setup-pw2',         'placeholder', 'setup_confirm_placeholder');

  // Auth — login screen
  set('auth-login-title',   'login_title');
  set('auth-login-desc',    'login_desc');
  set('login-pw-label',     'login_pw_label');
  set('login-footer',       'login_footer');
  attr('login-pw',          'placeholder', 'login_pw_placeholder');
  const loginBtn = document.getElementById('login-btn');
  if (loginBtn && !loginBtn.disabled) loginBtn.textContent = t('login_btn');
  const rememberLabel = document.getElementById('remember-label');
  if (rememberLabel) rememberLabel.textContent = t('login_remember');

  // Sidebar static labels
  set('sb-logo-sub',        'app_sub');
  set('sb-stat-label',      'sb_stat_label');
  set('sb-stat-unit',       'sb_stat_unit');

  // Mobile nav labels
  set('mob-label-dashboard','nav_dashboard');
  set('mob-label-cellar',   'nav_cellar');
  set('mob-label-stats',    'nav_stats');
  set('mob-label-settings', 'nav_settings');

  // Lang toggle buttons: mark active
  document.querySelectorAll('.lang-btn').forEach(btn => {
    btn.classList.toggle('act', btn.dataset.lang === currentLang);
  });
}

// ── Translation dictionaries ───────────────────────────────────────────────────

const STRINGS = {

// ── English ───────────────────────────────────────────────────────────────────
en: {
  app_sub: 'Wine Cellar',

  // Auth — setup
  setup_title:              'Welcome to La Cave',
  setup_desc:               'Set the family password to protect your cellar.',
  setup_pw_label:           'Password',
  setup_pw_placeholder:     'Choose a password',
  setup_confirm_label:      'Confirm password',
  setup_confirm_placeholder:'Repeat password',
  setup_btn:                'Set password & enter',
  setup_err_short:          'At least 4 characters.',
  setup_err_match:          'Passwords do not match.',
  setup_success:            'Password set! Taking you in…',

  // Auth — login
  login_title:              'Welcome back',
  login_desc:               'Enter the family password to access your cellar.',
  login_pw_label:           'Password',
  login_pw_placeholder:     'Family password',
  login_remember:           'Stay logged in on this device',
  login_btn:                'Enter cellar',
  login_btn_checking:       'Checking…',
  login_err_empty:          'Please enter the password.',
  login_err_wrong:          'Incorrect password.',
  login_footer:             'Forgot the password? An admin can reset it in Settings.',

  // Sidebar
  sb_stat_label:            'Total cellar',
  sb_stat_unit:             'bottles',

  // Navigation
  nav_dashboard:            'Dashboard',
  nav_cellar:               'My Cellar',
  nav_stats:                'Statistics',
  nav_settings:             'Settings',

  // Sync status
  sync_local:               'Local only',
  sync_syncing:             'Syncing…',
  sync_synced:              'Synced',
  sync_error:               'Sync error',
  sync_offline:             'Offline',
  sync_remote_update:       'Cellar updated from another device',

  // Dashboard
  dash_title:               'Dashboard',
  dash_sub:                 'Your cellar at a glance',
  stat_bottles:             'Bottles',
  stat_bottles_unit:        'in cellar',
  stat_unique:              'Unique wines',
  stat_unique_unit:         'labels',
  stat_regions:             'Regions',
  stat_regions_unit:        'represented',
  stat_ready:               'Ready to drink',
  stat_ready_unit:          'bottles in window',
  dash_by_color:            'By color',
  dash_recent:              'Recently added',
  dash_no_wines:            'No wines yet. Add one!',
  dash_collection_value:    'Collection value',
  dash_estimated_total:     'estimated total',
  dash_avg_per_bottle:      'avg per bottle',
  dash_avg_vintage:         'avg vintage',
  dash_wishlist_n:          '{n} wine on your wishlist',
  dash_wishlist_n_pl:       '{n} wines on your wishlist',
  dash_view_arrow:          'View →',

  // Cellar / Wishlist
  tab_cellar:               'My Cellar',
  tab_wishlist:             'Wishlist',
  cellar_title:             'My Cellar',
  wishlist_title:           'Wishlist',
  cellar_sub:               '{n} wine · {b} bottles',
  cellar_sub_pl:            '{n} wines · {b} bottles',
  wishlist_sub:             '{n} wine on wishlist',
  wishlist_sub_pl:          '{n} wines on wishlist',
  btn_add_wine:             'Add wine',
  btn_add_wishlist:         'Add to wishlist',
  toggle_view:              'Toggle view',
  search_placeholder:       'Search wines, producers, regions…',
  sort_date:                'Date added',
  sort_name:                'Name',
  sort_producer:            'Producer',
  sort_vintage:             'Vintage',
  sort_quantity:            'Quantity',
  sort_price:               'Price',
  pill_all:                 'All',
  empty_cellar_title:       'Your cellar is empty',
  empty_cellar_sub:         'Add your first bottle to get started.',
  empty_wishlist_title:     'Your wishlist is empty',
  empty_wishlist_sub:       'Use the toggle when adding a wine to save it here.',
  empty_search_title:       'No wines found',
  empty_search_sub:         'Try adjusting your search or filters',
  ascending:                'Ascending',
  descending:               'Descending',

  // Wine card / list
  nv:                       'NV',
  acquire:                  'Acquire',
  consume_title:            'Consume 1 bottle',
  col_wine:                 'Wine',
  col_producer:             'Producer',
  col_region:               'Region',
  col_year:                 'Year',
  col_qty:                  'Qty',
  col_rating:               'Rating',

  // Wine detail
  back:                     'Back',
  btn_edit:                 'Edit',
  btn_edit_wine:            'Edit wine',
  btn_delete:               'Delete',
  wishlist_badge:           'Wishlist',
  unknown_producer:         'Unknown producer',
  drink_window:             'Drink window: {from} – {until}',
  drink_now:                'now',
  drink_forever:            '∞',
  field_vintage:            'Vintage',
  field_quantity:           'Quantity',
  field_region:             'Region',
  field_price_btl:          'Price / btl',
  acquire_btn:              'Acquire — Add to Cellar',
  out_of_stock:             'Out of stock',
  consume_btn:              'Consume bottle',

  // Drink status labels
  drink_aging:              'Aging',
  drink_ready:              'Ready',
  drink_peak:               'Past peak',

  // Wine colors
  color_red:                'Red',
  color_white:              'White',
  color_rosé:               'Rosé',
  color_sparkling:          'Sparkling',
  color_dessert:            'Dessert',
  color_fortified:          'Fortified',

  // Form
  form_type_cellar:         'Cellar',
  form_type_wishlist:       'Wishlist',
  field_wine_name:          'Wine name *',
  field_producer:           'Producer',
  field_vintage_label:      'Vintage',
  field_varietal:           'Grape / varietal',
  field_region_label:       'Region',
  field_country:            'Country',
  field_color:              'Wine color',
  field_quantity_label:     'Quantity',
  field_price_label:        'Price per bottle ({currency})',
  field_location:           'Storage location',
  field_drink_from:         'Drink from (year)',
  field_drink_until:        'Drink until (year)',
  field_personal_rating:    'Personal rating',
  stars:                    '{n} star',
  stars_pl:                 '{n} stars',
  not_rated:                'Not rated',
  clear:                    'Clear',
  field_notes:              'Tasting notes',
  notes_placeholder:        'Color, aromas, palate, drinking window…',
  shortcuts_title:          'Keyboard Shortcuts',
  shortcut_esc:             'Close / go back',
  shortcut_new:             'Add new wine',
  shortcut_search:          'Focus search',
  shortcut_dash:            'Go to Dashboard',
  shortcut_cellar:          'Go to Cellar',
  shortcut_stats:           'Go to Stats',
  shortcut_navigate:        'Navigate list',
  shortcut_open:            'Open wine',
  shortcut_edit:            'Edit wine',
  shortcut_rate:            'Rate wine',
  shortcut_help:            'Show this help',
  wine_name_placeholder:    'e.g. Barolo',
  producer_placeholder:     'e.g. Giacomo Conterno',
  vintage_placeholder:      'e.g. 2019',
  varietal_placeholder:     'e.g. Nebbiolo',
  region_placeholder:       'e.g. Piedmont',
  country_placeholder:      'e.g. Italy',
  location_placeholder:     'e.g. Rack A · Shelf 2 · Slot 4',
  btn_cancel:               'Cancel',
  btn_save:                 'Save changes',
  btn_add_to_cellar:        'Add to cellar',
  btn_add_to_wishlist:      'Add to wishlist',
  form_edit_title:          'Edit wine',
  form_add_title:           'Add wine',
  form_add_wl_title:        'Add to wishlist',

  // Toast messages
  toast_wine_updated:       'Wine updated',
  toast_wine_added:         'Wine added to cellar',
  toast_wine_added_wl:      'Added to wishlist',
  toast_wine_removed:       'Wine removed',
  toast_wine_acquired:      '{name} added to your cellar',
  toast_consumed:           'One bottle of {name} consumed',
  toast_exported:           'Collection exported',
  toast_csv_exported:       'CSV exported',
  toast_imported:           'Imported {n} new wines',
  toast_cleared:            'Cellar cleared',
  toast_name_required:      'Wine name is required',
  toast_invalid_file:       'Invalid file format',
  toast_photo_added:        'Photo added',
  toast_photo_removed:      'Photo removed',
  toast_photo_too_large:    '{name} is too large (max 5MB)',
  toast_tasting_added:      'Tasting entry added',
  toast_tasting_removed:    'Tasting entry removed',
  toast_pairings_added:     'Suggested pairings added',

  // Confirm dialogs
  confirm_delete:           'Remove "{name}" from your {label}?',
  confirm_reset:            'Delete ALL wines permanently? This cannot be undone.',
  label_cellar:             'cellar',
  label_wishlist:           'wishlist',

  // Statistics
  stats_title:              'Statistics',
  stats_sub:                'Collection insights',
  stat_portfolio:           'Portfolio value',
  stat_estimated:           'estimated',
  stat_avg_value:           'Avg bottle value',
  stat_per_bottle:          'per bottle',
  stat_avg_vintage_label:   'Avg vintage',
  stat_mean_year:           'mean year',
  chart_by_color:           'Bottles by color',
  chart_by_country:         'Bottles by country',
  chart_by_decade:          'Bottles by decade',
  chart_ready:              'Ready to drink now',
  chart_consumption:        'Consumption (12 months)',
  chart_consumed_color:     'Consumed by color',
  chart_spend:              'Monthly spend',
  no_data:                  'No data yet',
  no_vintage_data:          'No vintage data',
  no_wines_window:          'No wines currently in window',

  // Settings
  settings_title:           'Settings',
  sect_export:              'Export',
  sect_session:             'Session',
  sect_sync:                'Sync — Firebase Firestore',
  sect_security:            'Security',
  sect_data:                'Data',
  sect_about:               'About',
  sect_language:            'Language',

  export_json_label:        'Export JSON',
  export_json_sub:          'Full backup of all wines and metadata',
  export_csv_label:         'Export CSV',
  export_csv_sub:           'Spreadsheet-compatible format',
  btn_export:               'Export',

  lock_label:               'Lock session',
  lock_sub:                 'Logs out from this device',
  btn_lock:                 'Lock & logout',

  sync_connected_label:     'Connected · Real-time sync active',
  sync_connected_sub:       'All devices opening this URL share the same cellar automatically. Send the URL to family — no setup needed on their end.',
  btn_sync_now:             'Sync now',
  sync_not_configured_label:'Not configured — local only',
  sync_not_configured_sub:  'Edit config.js in your repo and fill in the Firebase values. Once deployed, all devices sync automatically with no per-device setup.',
  sync_setup_title:         'One-time setup (~10 min):',
  sync_step1:               'Go to console.firebase.google.com → New project.',
  sync_step2:               'Firestore Database → Create database → test mode → pick a region.',
  sync_step3:               'Project Settings (gear) → Your apps → </> → Register → copy config values.',
  sync_step4:               'Paste values into config.js → commit → push → done.',

  setup_required_title:     'Setup required',
  setup_required_label:     'Finalise configuration',
  setup_required_sub:       'Generate a hash in Security below, paste it into FAMILY_PASSWORD_HASH in config.js, commit, and push. Until then the password is only in this browser\'s localStorage and won\'t work on other devices.',

  pw_locked_label:          'Password locked in config.js',
  pw_bootstrap_label:       'Bootstrap password (localStorage only)',
  pw_locked_sub:            'Password hash is hardcoded in config.js. No visitor can set their own account.',
  pw_bootstrap_sub:         'Temporary password stored only in this browser. Harden it: generate a hash below and paste it into FAMILY_PASSWORD_HASH in config.js, then push.',

  gen_hash_title:           'Generate hash',
  gen_hash_placeholder:     'Type any password to see its hash',
  gen_hash_note:            'Paste into FAMILY_PASSWORD_HASH or ADMIN_PASSWORD_HASH in config.js, commit, and push.',

  change_pw_title:          'Change family password',
  cpw_current_placeholder:  'Current password',
  cpw_new_placeholder:      'New password (min 4 chars)',
  cpw_confirm_placeholder:  'Repeat new password',
  btn_gen_hash:             'Generate new hash',

  cpw_err_wrong:            'Current password incorrect.',
  cpw_err_short:            'At least 4 characters.',
  cpw_err_match:            'Passwords do not match.',

  import_json_label:        'Import JSON',
  import_json_sub:          'Merge wines from a previous backup (skips duplicates)',
  btn_import:               'Import',
  reset_label:              'Reset cellar',
  reset_sub:                'Permanently delete all wines',
  btn_clear:                'Clear all',

  about_sub:                'Self-hosted wine cellar · Firebase real-time sync · No server required',

  lang_label:               'Language',
  lang_sub:                 'Interface language',

  // V2: Photos
  photos_title:             'Photos',
  add_photo:                'Add photos',
  photo_caption_placeholder:'Caption (optional)',
  no_photos:                'No photos yet',
  view_gallery:             'View gallery',
  photo_gallery_title:      'Photo Gallery',

  // V2: Tasting Journal
  tastings_title:           'Tasting Journal',
  add_tasting:              'Add tasting entry',
  tasting_date:             'Date',
  tasting_appearance:       'Appearance',
  tasting_nose:             'Nose',
  tasting_palate:           'Palate',
  tasting_finish:           'Finish',
  tasting_occasion:         'Occasion',
  tasting_notes:            'Notes',
  no_tastings:              'No tasting entries yet',
  btn_save_tasting:         'Save tasting',
  tasting_form_title:       'New Tasting Entry',
  appearance_placeholder:   'e.g. Deep ruby, medium viscosity',
  nose_placeholder:         'e.g. Cherry, leather, tobacco',
  palate_placeholder:       'e.g. Full-bodied, ripe tannins',
  finish_placeholder:       'e.g. Long, spicy finish',
  occasion_placeholder:     'e.g. Dinner with friends',
  tasting_notes_placeholder:'Overall impressions, food pairing, etc.',

  // V2: Tags
  tags_title:               'Tags',
  add_tag:                  'Add tag',
  tag_placeholder:          'e.g. organic, natural, gift',
  no_tags:                  'No tags yet',
  all_tags:                 'All tags in collection',

  // V2: Food Pairings
  pairings_title:           'Food Pairings',
  add_pairing:              'Add pairing',
  pairing_placeholder:      'e.g. Grilled steak',
  suggested_pairings:       'Suggested pairings',
  use_suggestions:          'Use all suggestions',
  no_pairings:              'No food pairings yet',

  // V2: Investment Tracking
  investment_title:         'Investment',
  purchase_price:           'Purchase price',
  purchase_date:            'Purchase date',
  current_value:            'Current value',
  value_change:             'Value change',
  gain:                     'Gain',
  loss:                     'Loss',

  // V2: Advanced Filters
  filter_by_tags:           'Filter by tags',
  filter_by_rating:         'Filter by rating',
  filter_by_price:          'Filter by price',
  filter_by_year:           'Filter by year',
  clear_filters:            'Clear all filters',
  active_filters:           '{n} active filter',
  active_filters_pl:        '{n} active filters',

  // V2: Share
  share_wine:               'Share wine',
  generate_card:            'Generate card',
  copy_link:                'Copy link',
  link_copied:              'Link copied',

  // V2: Swipe Actions
  swipe_consume:            'Consume',
  swipe_edit:               'Edit',
  swipe_delete:             'Delete',

  // Detail tabs
  tab_detail_info:            'Info',
  tab_detail_history:         'History',
  tab_detail_related:         'Related',

  // Consumption history
  history_empty:              'No consumption history yet.',
  history_count:              '{n} bottle consumed',
  history_count_pl:           '{n} bottles consumed',
  history_no_note:            'No note',
  history_undo_title:         'Undo this entry',
  tasting_occasion:           'Occasion',
  tasting_paired:             'Paired with',
  tasting_appearance:         'Appearance',
  tasting_nose:               'Nose',
  tasting_palate:             'Palate',
  tasting_finish:             'Finish',
  tasting_score:              'Score',
  tasting_edit:               'Edit tasting note',
  tasting_save:               'Save',

  // Related wines
  related_empty:              'No related wines found.',

  // Dashboard extras
  dash_drink_tonight:         'Drink Tonight',
  stat_consumed:              'Consumed',
  stat_consumed_unit:         'bottles',

  // Form extras
  form_more_details:          'More details',
  field_section:              'Section',
  field_rack_slot:            'Rack slot',
  slots_none_hint:            'No slots created yet.',
  slots_none_link:            'Create slots in admin →',
  field_purchase_date:        'Purchase date',
  field_store:                'Store / Source',

  // Filter panel
  filter_status:              'Status',
  filter_min_rating:          'Min rating',

  // Stats extras
  chart_varietals:            'Varietals',
  chart_drink_window:         'Drink window',

  // Settings extras
  appearance_label:           'Appearance',
  dark_mode:                  'Dark mode',
  light_mode:                 'Light mode',
  system_mode:                'System ({mode})',

  // Rack tags
  rack_title:                 'Rack Tags',
  rack_header_sub:            '{n} slot',
  rack_header_sub_pl:         '{n} slots',
  btn_print_tags:             'Print tags',
  rack_tags_sub:              'defined · Scan a tag to look up the wine in that slot',
  btn_manage_tags:            'Manage tags',

  // About
  about_config:               'Edit only config.js to configure.',

  // Slot management
  slot_label_required:        'Please enter a slot label',
  slot_created:               'Slot "{label}" created',
  slots_no_labels:            'No labels entered',
  slots_created:              '{n} slot created',
  slots_created_pl:           '{n} slots created',

  // Batch delete
  confirm_delete_selected:    'Delete {n} wine?',
  confirm_delete_selected_pl: 'Delete {n} wines?',

  // Photo error
  toast_photo_error:          'Could not load photo',

  // Wine database / label scan
  scan_label:                 'Scan label',
  scan_label_title:           'Scan wine label',
  scan_label_hint:            'Point camera at the wine label',
  search_wine_db:             'Search wine database…',
  no_match_found:             'No match found',
  wine_filled_from_db:        'Wine details filled from database',
  ocr_reading:                'Reading label…',
  ocr_no_text:                'No readable text found on label',
  ocr_failed:                 'Label reading failed',
  ocr_found_words:            'Words found on label',
  ocr_tap_to_search:          'Tap a line to search the wine database',
  photo_capture_failed:       'Photo capture failed',
  photo_compress_failed:      'Could not process photo',
  remove:                     'Remove',
  close:                      'Close',

  // External database match
  community_rating:           'Community rating',
  matched_from_db:            'Matched',
  unlink_db_match:            'Unlink',

  // DB loading
  db_loading:                 'Loading wine database…',
  db_loading_sub:             'One-time download (≈12 MB)',

  // OCR settings
  ocr_enable_label:           'Auto-read labels with OCR',
  ocr_enable_sub:             'After capturing a label photo, automatically try to read the text. Requires internet to download the OCR engine (≈10 MB) once.',

},

// ── German ────────────────────────────────────────────────────────────────────
de: {
  app_sub: 'Weinkeller',

  // Auth — setup
  setup_title:              'Willkommen bei La Cave',
  setup_desc:               'Lege das Familienpasswort fest, um deinen Keller zu schützen.',
  setup_pw_label:           'Passwort',
  setup_pw_placeholder:     'Passwort wählen',
  setup_confirm_label:      'Passwort bestätigen',
  setup_confirm_placeholder:'Passwort wiederholen',
  setup_btn:                'Passwort setzen & eintreten',
  setup_err_short:          'Mindestens 4 Zeichen.',
  setup_err_match:          'Passwörter stimmen nicht überein.',
  setup_success:            'Passwort gesetzt! Du wirst weitergeleitet…',

  // Auth — login
  login_title:              'Willkommen zurück',
  login_desc:               'Gib das Familienpasswort ein, um auf deinen Keller zuzugreifen.',
  login_pw_label:           'Passwort',
  login_pw_placeholder:     'Familienpasswort',
  login_remember:           'Auf diesem Gerät angemeldet bleiben',
  login_btn:                'Keller betreten',
  login_btn_checking:       'Prüfe…',
  login_err_empty:          'Bitte Passwort eingeben.',
  login_err_wrong:          'Falsches Passwort.',
  login_footer:             'Passwort vergessen? Ein Admin kann es in den Einstellungen zurücksetzen.',

  // Sidebar
  sb_stat_label:            'Keller gesamt',
  sb_stat_unit:             'Flaschen',

  // Navigation
  nav_dashboard:            'Übersicht',
  nav_cellar:               'Mein Keller',
  nav_stats:                'Statistiken',
  nav_settings:             'Einstellungen',

  // Sync status
  sync_local:               'Nur lokal',
  sync_syncing:             'Synchronisiere…',
  sync_synced:              'Synchronisiert',
  sync_error:               'Sync-Fehler',
  sync_offline:             'Offline',
  sync_remote_update:       'Keller wurde von einem anderen Gerät aktualisiert',

  // Dashboard
  dash_title:               'Übersicht',
  dash_sub:                 'Dein Keller auf einen Blick',
  stat_bottles:             'Flaschen',
  stat_bottles_unit:        'im Keller',
  stat_unique:              'Einzigartige Weine',
  stat_unique_unit:         'Etiketten',
  stat_regions:             'Regionen',
  stat_regions_unit:        'vertreten',
  stat_ready:               'Trinkbereit',
  stat_ready_unit:          'Flaschen im Fenster',
  dash_by_color:            'Nach Farbe',
  dash_recent:              'Zuletzt hinzugefügt',
  dash_no_wines:            'Noch keine Weine. Füge einen hinzu!',
  dash_collection_value:    'Sammlungswert',
  dash_estimated_total:     'geschätzt gesamt',
  dash_avg_per_bottle:      'Ø pro Flasche',
  dash_avg_vintage:         'Ø Jahrgang',
  dash_wishlist_n:          '{n} Wein auf deiner Wunschliste',
  dash_wishlist_n_pl:       '{n} Weine auf deiner Wunschliste',
  dash_view_arrow:          'Anzeigen →',

  // Cellar / Wishlist
  tab_cellar:               'Mein Keller',
  tab_wishlist:             'Wunschliste',
  cellar_title:             'Mein Keller',
  wishlist_title:           'Wunschliste',
  cellar_sub:               '{n} Wein · {b} Flaschen',
  cellar_sub_pl:            '{n} Weine · {b} Flaschen',
  wishlist_sub:             '{n} Wein auf Wunschliste',
  wishlist_sub_pl:          '{n} Weine auf Wunschliste',
  btn_add_wine:             'Wein hinzufügen',
  btn_add_wishlist:         'Zur Wunschliste',
  toggle_view:              'Ansicht wechseln',
  search_placeholder:       'Weine, Produzenten, Regionen suchen…',
  sort_date:                'Datum hinzugefügt',
  sort_name:                'Name',
  sort_producer:            'Produzent',
  sort_vintage:             'Jahrgang',
  sort_quantity:            'Anzahl',
  sort_price:               'Preis',
  pill_all:                 'Alle',
  empty_cellar_title:       'Dein Keller ist leer',
  empty_cellar_sub:         'Füge deine erste Flasche hinzu, um zu starten.',
  empty_wishlist_title:     'Deine Wunschliste ist leer',
  empty_wishlist_sub:       'Benutze den Schalter beim Hinzufügen, um Weine hier zu speichern.',
  empty_search_title:       'Keine Weine gefunden',
  empty_search_sub:         'Suche oder Filter anpassen',
  ascending:                'Aufsteigend',
  descending:               'Absteigend',

  // Wine card / list
  nv:                       'o.J.',
  acquire:                  'Erwerben',
  consume_title:            '1 Flasche trinken',
  col_wine:                 'Wein',
  col_producer:             'Produzent',
  col_region:               'Region',
  col_year:                 'Jahr',
  col_qty:                  'Anz.',
  col_rating:               'Bewertung',

  // Wine detail
  back:                     'Zurück',
  btn_edit:                 'Bearbeiten',
  btn_edit_wine:            'Wein bearbeiten',
  btn_delete:               'Löschen',
  wishlist_badge:           'Wunschliste',
  unknown_producer:         'Unbekannter Produzent',
  drink_window:             'Trinkreife: {from} – {until}',
  drink_now:                'jetzt',
  drink_forever:            '∞',
  field_vintage:            'Jahrgang',
  field_quantity:           'Anzahl',
  field_region:             'Region',
  field_price_btl:          'Preis / Flasche',
  acquire_btn:              'Erwerben — In den Keller',
  out_of_stock:             'Nicht vorrätig',
  consume_btn:              'Flasche trinken',

  // Drink status labels
  drink_aging:              'Lagernd',
  drink_ready:              'Trinkbereit',
  drink_peak:               'Überschritten',

  // Wine colors
  color_red:                'Rotwein',
  color_white:              'Weisswein',
  color_rosé:               'Rosé',
  color_sparkling:          'Schaumwein',
  color_dessert:            'Dessertwein',
  color_fortified:          'Likörwein',

  // Form
  form_type_cellar:         'Keller',
  form_type_wishlist:       'Wunschliste',
  field_wine_name:          'Weinname *',
  field_producer:           'Produzent',
  field_vintage_label:      'Jahrgang',
  field_varietal:           'Rebsorte',
  field_region_label:       'Region',
  field_country:            'Land',
  field_color:              'Weinfarbe',
  field_quantity_label:     'Anzahl',
  field_price_label:        'Preis pro Flasche ({currency})',
  field_location:           'Lagerort',
  field_drink_from:         'Trinkreife ab (Jahr)',
  field_drink_until:        'Trinkreife bis (Jahr)',
  field_personal_rating:    'Persönliche Bewertung',
  stars:                    '{n} Stern',
  stars_pl:                 '{n} Sterne',
  not_rated:                'Nicht bewertet',
  clear:                    'Löschen',
  field_notes:              'Verkostungsnotizen',
  notes_placeholder:        'Farbe, Aromen, Gaumen, Trinkreife…',
  shortcuts_title:          'Tastaturkürzel',
  shortcut_esc:             'Schließen / Zurück',
  shortcut_new:             'Neuen Wein hinzufügen',
  shortcut_search:          'Suche fokussieren',
  shortcut_dash:            'Zur Übersicht',
  shortcut_cellar:          'Zum Keller',
  shortcut_stats:           'Zu Statistiken',
  shortcut_navigate:        'In Liste navigieren',
  shortcut_open:            'Wein öffnen',
  shortcut_edit:            'Wein bearbeiten',
  shortcut_rate:            'Wein bewerten',
  shortcut_help:            'Diese Hilfe anzeigen',
  wine_name_placeholder:    'z.B. Barolo',
  producer_placeholder:     'z.B. Giacomo Conterno',
  vintage_placeholder:      'z.B. 2019',
  varietal_placeholder:     'z.B. Nebbiolo',
  region_placeholder:       'z.B. Piemont',
  country_placeholder:      'z.B. Italien',
  location_placeholder:     'z.B. Regal A · Reihe 2 · Fach 4',
  btn_cancel:               'Abbrechen',
  btn_save:                 'Änderungen speichern',
  btn_add_to_cellar:        'In den Keller',
  btn_add_to_wishlist:      'Zur Wunschliste',
  form_edit_title:          'Wein bearbeiten',
  form_add_title:           'Wein hinzufügen',
  form_add_wl_title:        'Zur Wunschliste',

  // Toast messages
  toast_wine_updated:       'Wein aktualisiert',
  toast_wine_added:         'Wein in den Keller aufgenommen',
  toast_wine_added_wl:      'Zur Wunschliste hinzugefügt',
  toast_wine_removed:       'Wein entfernt',
  toast_wine_acquired:      '{name} wurde in den Keller aufgenommen',
  toast_consumed:           'Eine Flasche {name} getrunken',
  toast_exported:           'Sammlung exportiert',
  toast_csv_exported:       'CSV exportiert',
  toast_imported:           '{n} neue Weine importiert',
  toast_cleared:            'Keller geleert',
  toast_name_required:      'Weinname ist erforderlich',
  toast_invalid_file:       'Ungültiges Dateiformat',
  toast_photo_added:        'Foto hinzugefügt',
  toast_photo_removed:      'Foto entfernt',
  toast_photo_too_large:    '{name} ist zu groß (max 5MB)',
  toast_tasting_added:      'Verkostungsnotiz hinzugefügt',
  toast_tasting_removed:    'Verkostungsnotiz entfernt',
  toast_pairings_added:     'Vorgeschlagene Pairings hinzugefügt',

  // Confirm dialogs
  confirm_delete:           '"{name}" aus deiner {label} entfernen?',
  confirm_reset:            'ALLE Weine dauerhaft löschen? Dies kann nicht rückgängig gemacht werden.',
  label_cellar:             'Keller',
  label_wishlist:           'Wunschliste',

  // Statistics
  stats_title:              'Statistiken',
  stats_sub:                'Einblicke in die Sammlung',
  stat_portfolio:           'Sammlungswert',
  stat_estimated:           'geschätzt',
  stat_avg_value:           'Ø Flaschenwert',
  stat_per_bottle:          'pro Flasche',
  stat_avg_vintage_label:   'Ø Jahrgang',
  stat_mean_year:           'Durchschnittsjahr',
  chart_by_color:           'Flaschen nach Farbe',
  chart_by_country:         'Flaschen nach Land',
  chart_by_decade:          'Flaschen nach Dekade',
  chart_ready:              'Jetzt trinkbereit',
  chart_consumption:        'Konsum (12 Monate)',
  chart_consumed_color:     'Getrunken nach Farbe',
  chart_spend:              'Monatliche Ausgaben',
  no_data:                  'Noch keine Daten',
  no_vintage_data:          'Keine Jahrgangsdaten',
  no_wines_window:          'Aktuell keine Weine im Trinkreifefenster',

  // Settings
  settings_title:           'Einstellungen',
  sect_export:              'Export',
  sect_session:             'Sitzung',
  sect_sync:                'Sync — Firebase Firestore',
  sect_security:            'Sicherheit',
  sect_data:                'Daten',
  sect_about:               'Über',
  sect_language:            'Sprache',

  export_json_label:        'JSON exportieren',
  export_json_sub:          'Vollständige Sicherung aller Weine und Metadaten',
  export_csv_label:         'CSV exportieren',
  export_csv_sub:           'Tabellenkompatibles Format',
  btn_export:               'Exportieren',

  lock_label:               'Sitzung sperren',
  lock_sub:                 'Meldet dieses Gerät ab',
  btn_lock:                 'Sperren & abmelden',

  sync_connected_label:     'Verbunden · Echtzeit-Sync aktiv',
  sync_connected_sub:       'Alle Geräte, die diese URL öffnen, teilen automatisch denselben Keller. Sende die URL an Familienmitglieder — kein Setup nötig.',
  btn_sync_now:             'Jetzt synchronisieren',
  sync_not_configured_label:'Nicht konfiguriert — nur lokal',
  sync_not_configured_sub:  'Bearbeite config.js im Repo und trage die Firebase-Werte ein. Nach dem Deployment synchronisieren alle Geräte automatisch.',
  sync_setup_title:         'Einmalige Einrichtung (~10 Min.):',
  sync_step1:               'Gehe zu console.firebase.google.com → Neues Projekt.',
  sync_step2:               'Firestore-Datenbank → Erstellen → Testmodus → Region wählen.',
  sync_step3:               'Projekteinstellungen (Zahnrad) → Apps → </> → Registrieren → Config-Werte kopieren.',
  sync_step4:               'Werte in config.js einfügen → committen → pushen → fertig.',

  setup_required_title:     'Einrichtung erforderlich',
  setup_required_label:     'Konfiguration abschließen',
  setup_required_sub:       'Generiere unten einen Hash, füge ihn als FAMILY_PASSWORD_HASH in config.js ein, committen und pushen. Bis dahin gilt das Passwort nur in diesem Browser.',

  pw_locked_label:          'Passwort in config.js gesichert',
  pw_bootstrap_label:       'Bootstrap-Passwort (nur localStorage)',
  pw_locked_sub:            'Passwort-Hash ist in config.js fest eingetragen. Kein Besucher kann ein eigenes Konto erstellen.',
  pw_bootstrap_sub:         'Temporäres Passwort nur in diesem Browser. Sichern: unten Hash generieren, als FAMILY_PASSWORD_HASH in config.js einfügen, dann pushen.',

  gen_hash_title:           'Hash generieren',
  gen_hash_placeholder:     'Passwort eingeben, um den Hash zu sehen',
  gen_hash_note:            'In FAMILY_PASSWORD_HASH oder ADMIN_PASSWORD_HASH in config.js einfügen, committen und pushen.',

  change_pw_title:          'Familienpasswort ändern',
  cpw_current_placeholder:  'Aktuelles Passwort',
  cpw_new_placeholder:      'Neues Passwort (mind. 4 Zeichen)',
  cpw_confirm_placeholder:  'Neues Passwort wiederholen',
  btn_gen_hash:             'Neuen Hash generieren',

  cpw_err_wrong:            'Aktuelles Passwort falsch.',
  cpw_err_short:            'Mindestens 4 Zeichen.',
  cpw_err_match:            'Passwörter stimmen nicht überein.',

  import_json_label:        'JSON importieren',
  import_json_sub:          'Weine aus einem früheren Backup zusammenführen (Duplikate werden übersprungen)',
  btn_import:               'Importieren',
  reset_label:              'Keller zurücksetzen',
  reset_sub:                'Alle Weine dauerhaft löschen',
  btn_clear:                'Alles löschen',

  about_sub:                'Selbst gehosteter Weinkeller · Firebase-Echtzeit-Sync · Kein Server erforderlich',

  lang_label:               'Sprache',
  lang_sub:                 'Sprache der Benutzeroberfläche',

  // V2: Photos
  photos_title:             'Fotos',
  add_photo:                'Fotos hinzufügen',
  photo_caption_placeholder:'Bildunterschrift (optional)',
  no_photos:                'Noch keine Fotos',
  view_gallery:             'Galerie ansehen',
  photo_gallery_title:      'Fotogalerie',

  // V2: Tasting Journal
  tastings_title:           'Verkostungsjournal',
  add_tasting:              'Verkostung hinzufügen',
  tasting_date:             'Datum',
  tasting_appearance:       'Aussehen',
  tasting_nose:             'Nase',
  tasting_palate:           'Gaumen',
  tasting_finish:           'Abgang',
  tasting_occasion:         'Anlass',
  tasting_notes:            'Notizen',
  no_tastings:              'Noch keine Verkostungen',
  btn_save_tasting:         'Verkostung speichern',
  tasting_form_title:       'Neue Verkostung',
  appearance_placeholder:   'z.B. Tiefes Rubinrot, mittlere Viskosität',
  nose_placeholder:         'z.B. Kirsche, Leder, Tabak',
  palate_placeholder:       'z.B. Vollmundig, reife Tannine',
  finish_placeholder:       'z.B. Langer, würziger Abgang',
  occasion_placeholder:     'z.B. Abendessen mit Freunden',
  tasting_notes_placeholder:'Gesamteindruck, Speisebegleitung usw.',

  // V2: Tags
  tags_title:               'Tags',
  add_tag:                  'Tag hinzufügen',
  tag_placeholder:          'z.B. bio, natur, geschenk',
  no_tags:                  'Noch keine Tags',
  all_tags:                 'Alle Tags in der Sammlung',

  // V2: Food Pairings
  pairings_title:           'Speiseempfehlungen',
  add_pairing:              'Empfehlung hinzufügen',
  pairing_placeholder:      'z.B. Gegrilltes Steak',
  suggested_pairings:       'Vorgeschlagene Pairings',
  use_suggestions:          'Alle Vorschläge übernehmen',
  no_pairings:              'Noch keine Speiseempfehlungen',

  // V2: Investment Tracking
  investment_title:         'Investition',
  purchase_price:           'Kaufpreis',
  purchase_date:            'Kaufdatum',
  current_value:            'Aktueller Wert',
  value_change:             'Wertänderung',
  gain:                     'Gewinn',
  loss:                     'Verlust',

  // V2: Advanced Filters
  filter_by_tags:           'Nach Tags filtern',
  filter_by_rating:         'Nach Bewertung filtern',
  filter_by_price:          'Nach Preis filtern',
  filter_by_year:           'Nach Jahr filtern',
  clear_filters:            'Alle Filter löschen',
  active_filters:           '{n} aktiver Filter',
  active_filters_pl:        '{n} aktive Filter',

  // V2: Share
  share_wine:               'Wein teilen',
  generate_card:            'Karte erstellen',
  copy_link:                'Link kopieren',
  link_copied:              'Link kopiert',

  // V2: Swipe Actions
  swipe_consume:            'Trinken',
  swipe_edit:               'Bearbeiten',
  swipe_delete:             'Löschen',

  // Detail tabs
  tab_detail_info:            'Info',
  tab_detail_history:         'Verlauf',
  tab_detail_related:         'Ähnliche',

  // Consumption history
  history_empty:              'Noch kein Konsumverlauf.',
  history_count:              '{n} Flasche getrunken',
  history_count_pl:           '{n} Flaschen getrunken',
  history_no_note:            'Keine Notiz',
  history_undo_title:         'Eintrag rückgängig machen',
  tasting_occasion:           'Anlass',
  tasting_paired:             'Begleitung',
  tasting_appearance:         'Erscheinungsbild',
  tasting_nose:               'Duft',
  tasting_palate:             'Gaumen',
  tasting_finish:             'Abgang',
  tasting_score:              'Punkte',
  tasting_edit:               'Verkostungsnotiz bearbeiten',
  tasting_save:               'Speichern',

  // Related wines
  related_empty:              'Keine ähnlichen Weine gefunden.',

  // Dashboard extras
  dash_drink_tonight:         'Heute Abend trinken',
  stat_consumed:              'Getrunken',
  stat_consumed_unit:         'Flaschen',

  // Form extras
  form_more_details:          'Mehr Details',
  field_section:              'Bereich',
  field_rack_slot:            'Regalfach',
  slots_none_hint:            'Noch keine Fächer erstellt.',
  slots_none_link:            'Fächer im Admin erstellen →',
  field_purchase_date:        'Kaufdatum',
  field_store:                'Händler / Quelle',

  // Filter panel
  filter_status:              'Status',
  filter_min_rating:          'Min. Bewertung',

  // Stats extras
  chart_varietals:            'Rebsorten',
  chart_drink_window:         'Trinkreife',

  // Settings extras
  appearance_label:           'Erscheinungsbild',
  dark_mode:                  'Dunkelmodus',
  light_mode:                 'Hellmodus',
  system_mode:                'System ({mode})',

  // Rack tags
  rack_title:                 'Regaletiketten',
  rack_header_sub:            '{n} Fach',
  rack_header_sub_pl:         '{n} Fächer',
  btn_print_tags:             'Tags drucken',
  rack_tags_sub:              'definiert · QR-Code scannen, um den Wein im Fach zu finden',
  btn_manage_tags:            'Tags verwalten',

  // About
  about_config:               'Nur config.js bearbeiten, um zu konfigurieren.',

  // Slot management
  slot_label_required:        'Bitte Fachbezeichnung eingeben',
  slot_created:               'Fach „{label}" erstellt',
  slots_no_labels:            'Keine Bezeichnungen eingegeben',
  slots_created:              '{n} Fach erstellt',
  slots_created_pl:           '{n} Fächer erstellt',

  // Batch delete
  confirm_delete_selected:    '{n} Wein löschen?',
  confirm_delete_selected_pl: '{n} Weine löschen?',

  // Photo error
  toast_photo_error:          'Foto konnte nicht geladen werden',

  // Wine database / label scan
  scan_label:                 'Etikett scannen',
  scan_label_title:           'Weinetikett scannen',
  scan_label_hint:            'Kamera auf das Weinetikett richten',
  search_wine_db:             'Weindatenbank durchsuchen…',
  no_match_found:             'Kein Treffer gefunden',
  wine_filled_from_db:        'Weindetails aus der Datenbank übernommen',
  ocr_reading:                'Etikett wird gelesen…',
  ocr_no_text:                'Kein lesbarer Text auf dem Etikett gefunden',
  ocr_failed:                 'Etikettlesen fehlgeschlagen',
  ocr_found_words:            'Auf dem Etikett gefundene Wörter',
  ocr_tap_to_search:          'Tippen Sie auf eine Zeile, um die Weindatenbank zu durchsuchen',
  photo_capture_failed:       'Fotoaufnahme fehlgeschlagen',
  photo_compress_failed:      'Foto konnte nicht verarbeitet werden',
  remove:                     'Entfernen',
  close:                      'Schliessen',

  // External database match
  community_rating:           'Community-Bewertung',
  matched_from_db:            'Zugeordnet',
  unlink_db_match:            'Lösen',

  // DB loading
  db_loading:                 'Weindatenbank wird geladen…',
  db_loading_sub:             'Einmaliger Download (≈12 MB)',

  // OCR settings
  ocr_enable_label:           'Etiketten automatisch per OCR lesen',
  ocr_enable_sub:             'Versucht nach dem Fotografieren eines Etiketts automatisch, den Text zu erkennen. Erfordert Internet, um die OCR-Engine (≈10 MB) einmalig herunterzuladen.',

},
}; // end STRINGS

// ── Initial UI translation (runs immediately since scripts are at body end) ───
translateUI();
