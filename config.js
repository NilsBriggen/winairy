// ════════════════════════════════════════════════════════════════════════════
//  La Cave · Configuration
//  ★ This is the ONLY file you need to edit. ★
//
//  After editing, commit and push — every device gets the update automatically.
// ════════════════════════════════════════════════════════════════════════════

// ── 1. Firebase (real-time family sync) ─────────────────────────────────────
//  Leave as "YOUR_*" placeholders to run in local-only mode without sync.
//  Setup: Admin Settings → Sync — follow the steps shown there.

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAsyvz2R4oU1YmuQH-ChKRuwY3Vfar32kE",
  authDomain: "lacave-e0e48.firebaseapp.com",
  projectId: "lacave-e0e48",
  storageBucket: "lacave-e0e48.firebasestorage.app",
  messagingSenderId: "1083480897127",
  appId: "1:1083480897127:web:e46400bd5998ddc33b06c2",
};


// ── 2. Family password ───────────────────────────────────────────────────────
//  SHA-256 hash of the shared family password. Everyone uses the same password.
//  How to set / change: Admin Settings → Security → Generate hash → paste here → push.

const FAMILY_PASSWORD_HASH = "35bc6c20ba578c3b3b47a853da4e23575a62119b665b97fc2c40a31b45843394";


// ── 3. Admin password (optional) ─────────────────────────────────────────────
//  A separate password that unlocks admin features: data management, security
//  settings, sync configuration.
//
//  Leave as "PASTE_HASH_HERE" to give admin access to everyone who logs in
//  (good for single-person setups). Set a distinct hash to restrict admin
//  features to only the person who knows the admin password.
//
//  How to set: Admin Settings → Security → Generate hash → paste here → push.

const ADMIN_PASSWORD_HASH = "5963d8d99d7ed4b9b7bb41911b5406e1e30cc2c02ecfe92e72c3c17f95384be3";


// ── 4. Wine database release URL ─────────────────────────────────────────────
//  GitHub Pages does not serve Git LFS files. The database is stored as a
//  GitHub Release asset and fetched from there on first boot.
//  After rebuilding the database, create a release and update this URL.

const WINE_DB_URL = 'https://github.com/NilsBriggen/nilsbriggen.github.io/releases/latest/download/wine-db.json.gz';


// ── 5. App preferences ────────────────────────────────────────────────────────

const APP = {
  name:     "La Cave",   // Displayed in the sidebar and browser tab
  currency: "CHF",       // Used in price display and statistics
  version:  "2.0",       // Major.minor — patch is appended by CI (e.g. 2.0.42)
};
