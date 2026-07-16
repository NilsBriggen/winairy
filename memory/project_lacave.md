---
name: La Cave wine app
description: Self-hosted wine cellar SPA — key decisions and features implemented
type: project
---

La Cave is a vanilla JS/HTML/CSS SPA deployed on GitHub Pages. No build step. `config.js` is the only file users edit.

**Admin mode added (2026-04)**: Two passwords — `FAMILY_PASSWORD_HASH` (family login) and `ADMIN_PASSWORD_HASH` (admin login). If admin hash is placeholder, everyone is admin (backwards-compat). `isAdmin()` in auth.js computes admin state from stored session tokens. Admin settings show sync config, security (hash generator + change password), and data management. Regular users see only export + lock.

**Wishlist feature added (2026-04)**: `wishlist: boolean` flag on wines. `cellarTab` state in app.js drives which set is shown. All stat functions exclude wishlist wines. `filteredWines()` in utils.js reads `cellarTab` at call time. Wishlist cards show dashed border + gold "Acquire" button on hover. `acquireWine(id)` flips flag and re-renders in place.

**i18n added (2026-04)**: `js/i18n.js` loaded second (after config.js). `currentLang` in localStorage. `t(key, vars)` does flat key lookup with `{var}` interpolation. `translateUI()` patches static HTML elements by ID (auth screen labels, sidebar stat label/unit, mob-nav labels, lang buttons). `setLang(lang)` persists + calls translateUI + render. Language picker (EN/DE buttons) appears in auth screen and in Settings (top section, visible to all users). The four `const t = WT[...]` in render.js were renamed to `const wt` to avoid conflict with the `t()` function.

**Why:** Family wanted German UI; English remains default.

**How to apply:** When making further changes, remember the admin gate (`isAdmin()`) controls which settings sections render. The `cellarTab` global must stay in app.js (loaded last). Wishlist wines must always be excluded from dashboard/stats calculations. All new user-visible strings must use `t('key')` — add both EN and DE entries to `STRINGS` in i18n.js.
