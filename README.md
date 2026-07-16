# La Cave — Wine Cellar

A self-hosted wine cellar manager with real-time family sync via Firebase Firestore. Single-page app, no server required.

## Setup (one time)

### 1. Edit `config.js` — the only file you ever need to touch

```js
// Firebase (for real-time sync across family devices)
const FIREBASE_CONFIG = {
  apiKey:            "...",
  projectId:         "...",
  // etc.
};

// Shared family password (as a SHA-256 hash)
const FAMILY_PASSWORD_HASH = "...";
```

### 2. Get Firebase credentials (~10 min)

1. Go to [console.firebase.google.com](https://console.firebase.google.com) → New project
2. **Firestore Database** → Create database → *test mode* → pick a region close to you
3. **Project Settings** (gear icon) → Your apps → **</>** (Web) → Register → copy the `firebaseConfig` values into `config.js`

### 3. Set Firestore security rules

In the Firebase Console → Firestore → **Rules**, paste:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /lacave/{doc} {
      allow read, write: if request.auth != null;
    }
  }
}
```

This requires Firebase Anonymous Auth (handled automatically by the app). It prevents raw REST API access even if someone finds your config in View Source.

### 4. Set the family password

Open the deployed app. Since `FAMILY_PASSWORD_HASH` is still the placeholder, you'll see a one-time setup screen. Set a password — the app will show the hash. Copy it into `config.js` and push. No setup screen will ever appear again.

### 5. Deploy to GitHub Pages

```bash
git init
git add .
git commit -m "Initial deploy"
git remote add origin https://github.com/USERNAME/REPO.git
git push -u origin main
```

Then in the repo: **Settings → Pages → Source: main branch → Save**

Your app is live at `https://USERNAME.github.io/REPO`. Share the URL with family — no setup needed on their devices.

---

## Project structure

```
la-cave/
├── config.js          ← ★ Edit this (Firebase config + password hash)
├── index.html         ← App shell (never needs editing)
├── css/
│   └── style.css      ← All styles (never needs editing)
├── js/
│   ├── utils.js       ← Constants, icons, helper functions
│   ├── auth.js        ← Authentication and session management
│   ├── sync.js        ← Firebase Firestore real-time sync
│   ├── render.js      ← All UI rendering functions
│   └── app.js         ← State, actions, navigation, init
└── .nojekyll          ← Tells GitHub Pages to skip Jekyll processing
```

## Changing the password

1. Open the app → **Settings → Security → Generate hash**
2. Type the new password → copy the hash shown
3. Paste it into `FAMILY_PASSWORD_HASH` in `config.js`
4. `git commit && git push`

Family members keep using the same human-readable password — only the stored hash changes in the repo.

## Running locally

```bash
# Python (no install needed)
python3 -m http.server 8080
# then open http://localhost:8080

# Node.js
npx serve .
```

## Security model

| Layer | What it protects |
|---|---|
| App password (hardcoded hash) | Prevents UI access; no visitor can create their own account |
| Firebase Anonymous Auth | Prevents raw Firestore REST API access via stolen config |
| Private GitHub repo | Hides source code from casual inspection on github.com |

The app is designed for family use, not enterprise security. Data stored in Firestore is plain JSON. Don't store sensitive information beyond wine inventory.

## Keyboard shortcuts

| Shortcut | Action |
|---|---|
| `Esc` | Close form / go back |
| `⌘/Ctrl + N` | Add new wine |
| `⌘/Ctrl + F` | Focus search (in Cellar view) |
