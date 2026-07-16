La Cave V3 — Feature Upgrade Plan
Current state snapshot
Vanilla JS SPA, no build step, ~5 source files
Firebase Firestore (single-document model: lacave/cellar holds all wines)
Slots live only in localStorage — never sync to Firestore (known gap)
render.js is a 600+ line monolith doing full innerHTML replacement on every state change
No browser history integration — Back button always exits the app
Priority 1 — Data & Sync integrity (foundational, do first)
1a. Sync slots to Firestore
Current problem: Slots are saved only to localStorage. Two family members see different rack assignments. This is arguably the biggest bug in V2.

Fix: Store slots in a second Firestore document (lacave/slots). Extend sync.js with syncSlotsToFirestore(), loadSlotsFromFirestore(), and a startSlotsRealtime() listener. Follow the same debounce + echo-prevention pattern as wines.

Data model change: none — slots[] array format stays the same.

1b. Single-document Firestore limit & conflict model
Current problem: All wines are stored in one Firestore document. At ~100 wines with photos stripped out, this is fine; with 500+ wines it approaches the 1 MB document limit.

Fix for V3: Move to per-wine documents — lacave/wines/{wineId}. Benefits: atomic individual writes, no risk of hitting the doc limit, conflict per-entry (not whole collection). The real-time listener becomes a collection snapshot (onSnapshot on the collection). Cost: more Firestore reads on initial load (one per wine vs. one doc read) — acceptable for family-scale collections.

Migration path: On first V3 load, detect old single-doc format (lacave/cellar exists), migrate data to new collection, delete old doc.

1c. Schema versioning + safe migration
Add a schemaVersion field to every wine object. initApp() checks version and runs forward migrations before rendering. Eliminates silent breakage when fields are added.

Priority 2 — Navigation & app shell
2a. Real URL routing with History API
Current problem: Refreshing the page always goes to Dashboard. The back button exits to the browser's previous domain. Links cannot be bookmarked or shared (except slot QR codes which are already handled).

Implementation: Map each view to a URL path:


/           → dashboard
/cellar     → cellar (cellar tab)
/wishlist   → cellar (wishlist tab)
/wine/:id   → detail
/wine/:id/edit → form (edit)
/wine/new   → form (add)
/stats      → stats
/rack       → rack
/settings   → settings
Replace all go('view') calls with navigate('/path') which calls history.pushState then renders. A popstate listener handles back/forward. This also enables:

Sharing a wine detail link with family
Returning to the same wine after a refresh
2b. Optimistic rendering + partial updates
Replace full-page innerHTML replacement with targeted DOM patches for high-frequency operations (quantity adjust, consume bottle). Already partially done for adjustQty — systematize this. Eliminates the visible "flash" on quick quantity changes.

Priority 3 — Cellar & inventory
3a. Visual rack map (2D grid layout)
Current: Slots are a flat list with arbitrary text labels (e.g. "Rack A · Shelf 2 · Slot 4"). The rack view shows them as a list with QR codes.

V3: Structured rack model — a rack has a name, number of rows, and columns per row. Slots are cells in a 2D grid. The rack view renders a visual grid where occupied slots show the wine color and name, empty slots show "—".

Data model change:


// New rack object
{ id, name, rows, cols }
// Slot becomes a cell reference
{ id, rackId, row, col, label, wineId }
Add a "Racks" sub-view under the existing rack page where you create named racks (e.g. "Fridge", "Cave Nord") and define dimensions. The visual map makes finding a physical bottle trivial.

3b. Cellar sections as first-class objects
Current: section is a free-text string on each wine. allSections() derives sections dynamically.

V3: Sections become named collections with optional description and sort order. A section acts like a folder in the cellar view — click to expand/collapse, drag wines between sections. No data model breaking change needed, but add a cave_sections localStorage/Firestore key with ordering.

3c. Duplicate detection improvements
Current: Basic name-similarity check in the form. No enforcement.

V3: Check for same name + same producer + same vintage on form submit. Show a warning card with the existing duplicate before allowing save. Add a "merge into existing" action that sums quantities.

Priority 4 — Tasting & drinking log
4a. Structured tasting notes
Current: notes is a single free-text string. consumed[] entries have date and note.

V3: Each consumption entry becomes a full tasting record:


{
  date: '2026-03-15',
  occasion: 'dinner',        // free text
  pairedWith: 'lamb',        // free text
  appearance: '',            // optional structured notes
  nose: '',
  palate: '',
  finish: '',
  score: null,               // optional 100-point score (alongside existing 1–5 stars)
  rating: null,              // per-tasting rating, can override wine-level rating
  note: '',                  // existing free text, kept
}
The History tab in wine detail renders each entry with its structured fields. The existing plain note field on old entries stays valid (no migration needed).

4b. "Ready to drink" timeline / calendar view
Current: Drink window is stored as drink_from / drink_until years, shown as a status badge (Aging / Ready / Past Peak).

V3: A new "Timeline" view (accessible from Stats or the sidebar) showing all wines on a horizontal time axis grouped by type. Each wine is a bar spanning its drink window, color-coded by wine type. Hovering/tapping shows name, vintage, quantity.

Implementation: pure CSS/SVG timeline, no external charting library needed. The x-axis spans from the earliest drink_from to latest drink_until in the collection.

Priority 5 — Stats & analytics
5a. Consumption analytics
Current: Stats shows color distribution, countries, vintage distribution. Dashboard shows a "Consumed" count.

V3 additions to the Stats view:

Drinking rate: bottles consumed per month (rolling 12-month chart)
By color consumed: breakdown of what's actually being drunk vs. what's in cellar
Top drinkers: if multiple family members track consumption (requires optional consumedBy on entries)
Spend over time: purchaseDate + price → monthly spend chart
Cellar value trend: total portfolio value over time (requires storing snapshots — lightweight: save a daily value snapshot to a cave_value_history localStorage key)
5b. Vintage quality context
Embed a small static dataset of vintage ratings by region (Bordeaux, Burgundy, Rhône, Tuscany, Piedmont, etc.) for years 2000–2025. When viewing a wine detail, show a small vintage quality badge ("2015 — Exceptional in Bordeaux") if the wine's region matches. No API dependency — the data is ~50KB of static JSON embedded in the app.

Priority 6 — UX polish
6a. Keyboard navigation
Current: Escape, Ctrl+N, Ctrl+F, d, c, s, n shortcuts.

V3 additions:

↑/↓ to navigate wine list, Enter to open detail
e in detail view to open edit form
1–5 in detail to quickly set rating
? to show a shortcuts reference overlay
6b. Mobile swipe gestures
In the wine detail view, swipe left/right to navigate to the previous/next wine in the current filtered list. Swipe down to close (go back to cellar). Uses the TouchEvent API — no library needed.

6c. Notification / reminder system
Current: Dashboard alert for past-peak wines.

V3: Allow users to set a "drink by" reminder per wine. When a wine enters its window (or passes its peak), show a persistent banner on the dashboard and (if the user has granted permission) a browser Notification. The reminder check runs on every initApp.

6d. Dark/light/system theme
Current: Toggle between dark and light, stored in localStorage.

V3: Add a third option — "System" — that follows prefers-color-scheme. The settings UI shows three buttons (Dark / Light / System). When System is active, listen for matchMedia changes and update data-theme without reload.

Priority 7 — Technical architecture
7a. Split render.js
render.js at 24k tokens is the largest single file and the hardest to maintain. Split into:


js/views/
  dashboard.js
  cellar.js
  detail.js
  form.js
  stats.js
  settings.js
  rack.js
js/components/
  wineCard.js
  wineList.js
  filterPanel.js
  toast.js
Each view exports a single renderXxx() function. render.js becomes a 20-line router that imports these. Since the project deliberately has no build step, use ES module <script type="module"> throughout — supported in all modern browsers, no bundler needed.

7b. State management pattern
Current: Loose global let variables in app.js. Any function in any file can mutate any state.

V3: A single frozen state object + a pure setState(patch) function. setState merges the patch, calls render(), and schedules a save. No function directly mutates state — they call setState. This makes the data flow auditable and makes undo/redo straightforward to add later.


// Example
function adjustQty(id, delta) {
  setState({
    wines: state.wines.map(w =>
      w.id === id ? { ...w, quantity: Math.max(0, w.quantity + delta) } : w
    )
  });
}
7c. Photo storage in Firebase Storage (instead of base64 in Firestore)
Current: Photos are stored as base64 JPEG strings inside the wine object in Firestore. A single photo can be 50–150 KB, quickly bloating the document.

V3: Store photos in Firebase Storage at photos/{wineId}.jpg. The wine object stores only photo: 'https://storage.googleapis.com/...'. compressPhoto() uploads to Storage instead of encoding to base64. On delete, also delete from Storage.

Fallback: If Firebase Storage isn't configured, fall back to current base64 behavior. No setup burden on users who don't want to configure Storage.

7d. Service worker for full offline support
The manifest.json already exists. Add a minimal service worker that:

Pre-caches all static assets on install (HTML, CSS, JS, icons)
Serves cached assets on fetch
Falls back to Firestore's built-in offline persistence for data
Users can open the app with zero network connection and see their last-known cellar.

Summary table
#	Feature	Impact	Effort	Must-have for V3?
1a	Sync slots to Firestore	High	Low	Yes — bug fix
1b	Per-wine Firestore docs	High	Medium	Yes
1c	Schema versioning	Medium	Low	Yes
2a	URL routing	High	Medium	Yes
2b	Optimistic rendering	Medium	Low	Yes
3a	Visual rack map	High	High	Nice to have
3b	Sections as objects	Low	Low	No
3c	Duplicate merge	Medium	Low	No
4a	Structured tasting notes	High	Medium	Yes
4b	Drink window timeline	Medium	Medium	Nice to have
5a	Consumption analytics	Medium	Medium	Nice to have
5b	Vintage quality data	Low	Low	No
6a	Keyboard nav expansion	Low	Low	No
6b	Mobile swipe	Medium	Low	Yes
6c	Browser notifications	Low	Low	No
6d	System theme	Low	Low	No
7a	Split render.js	High	Medium	Yes — maintenance
7b	State management	High	Medium	Yes
7c	Firebase Storage photos	High	Medium	Nice to have
7d	Full service worker	Medium	Low	Yes
Suggested V3 sequence
Fix slots sync (1a) — ship immediately, it's a silent data loss bug
Schema versioning (1c) — install the migration harness before any data model changes
State management refactor + render.js split (7a, 7b) — architectural prerequisite for everything else
URL routing (2a) — unlocks shareability and proper back/forward
Per-wine Firestore docs (1b) — scale + conflict safety
Structured tasting notes (4a) — high-value feature, no breaking changes
Visual rack map (3a) — flagship V3 visual feature
Consumption analytics in Stats (5a)
Service worker (7d) — offline reliability
Mobile swipe (6b) + drink timeline (4b)