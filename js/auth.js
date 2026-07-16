// ════════════════════════════════════════════════════════════════════════════
//  auth.js — authentication and session management
// ════════════════════════════════════════════════════════════════════════════

// ── Hashing ───────────────────────────────────────────────────────────────────
async function hashPw(pw) {
  const msg = pw + '__lacave__v1';
  if (typeof window !== 'undefined' && window.crypto && window.crypto.subtle && window.crypto.subtle.digest) {
    try {
      const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(msg));
      return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
    } catch (e) {
      console.warn("Crypto digest failed, falling back to JS implementation.", e);
    }
  }
  // Fallback for non-secure contexts (e.g. testing over local IP)
  return await jsSha256(msg);
}

// Minimal SHA-256 fallback for non-secure contexts
async function jsSha256(str) {
  const utf8 = new TextEncoder().encode(str);
  const K = [
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ];
  let H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
  const ml = utf8.length;
  const paddingLen = (ml % 64 < 56) ? (56 - (ml % 64)) : (64 + 56 - (ml % 64));
  const m = new Uint8Array(ml + paddingLen + 8);
  m.set(utf8); m[ml] = 0x80;
  const view = new DataView(m.buffer);
  view.setUint32(m.length - 4, ml * 8);
  for (let i = 0; i < m.length; i += 64) {
    const W = new Uint32Array(64);
    for (let j = 0; j < 16; j++) W[j] = view.getUint32(i + j * 4);
    for (let j = 16; j < 64; j++) {
      const w15 = W[j - 15], w2 = W[j - 2];
      const s0 = (w15 >>> 7 | w15 << 25) ^ (w15 >>> 18 | w15 << 14) ^ (w15 >>> 3);
      const s1 = (w2 >>> 17 | w2 << 15) ^ (w2 >>> 19 | w2 << 13) ^ (w2 >>> 10);
      W[j] = (W[j - 16] + s0 + W[j - 7] + s1) | 0;
    }
    let [a,b,c,d,e,f,g,h] = H;
    for (let j = 0; j < 64; j++) {
      const S1 = (e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[j] + W[j]) | 0;
      const S0 = (a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      h = g; g = f; f = e; e = (d + temp1) | 0; d = c; c = b; b = a; a = (temp1 + temp2) | 0;
    }
    H = [(H[0]+a)|0, (H[1]+b)|0, (H[2]+c)|0, (H[3]+d)|0, (H[4]+e)|0, (H[5]+f)|0, (H[6]+g)|0, (H[7]+h)|0];
  }
  return H.map(x => (x >>> 0).toString(16).padStart(8, '0')).join('');
}

// ── Config checks ─────────────────────────────────────────────────────────────
function hasHardcodedPw() {
  return FAMILY_PASSWORD_HASH !== HASH_PLACEHOLDER;
}

function hasAdminPw() {
  try { return !!(ADMIN_PASSWORD_HASH && ADMIN_PASSWORD_HASH !== HASH_PLACEHOLDER); }
  catch { return false; }
}

/**
 * The hash to compare against for the family password.
 * Falls back to a bootstrap hash in localStorage when config.js still has the placeholder.
 */
function getCorrectHash() {
  return hasHardcodedPw() ? FAMILY_PASSWORD_HASH : localStorage.getItem('cave_pw_bootstrap');
}

// ── Admin mode ────────────────────────────────────────────────────────────────
/**
 * Returns true if the current session has admin privileges.
 *
 * Two cases grant admin access:
 *   1. ADMIN_PASSWORD_HASH is not configured → everyone is admin (backwards-compatible)
 *   2. ADMIN_PASSWORD_HASH is set and the stored admin token matches it
 */
function isAdmin() {
  if (!hasAdminPw()) return true;
  const token = sessionStorage.getItem('cave_admin_token') || localStorage.getItem('cave_admin_token_p');
  return !!(token && token === ADMIN_PASSWORD_HASH);
}

// ── Session check ─────────────────────────────────────────────────────────────
function isLoggedIn() {
  const token   = sessionStorage.getItem('cave_token') || localStorage.getItem('cave_token_p');
  const familyH = getCorrectHash();
  const adminH  = hasAdminPw() ? ADMIN_PASSWORD_HASH : null;
  return !!(token && familyH && (token === familyH || (adminH && token === adminH)));
}

// ── Login ─────────────────────────────────────────────────────────────────────
async function doLogin() {
  const pw       = document.getElementById('login-pw').value;
  const remember = document.getElementById('remember-me').checked;
  const err      = document.getElementById('login-err');
  const btn      = document.getElementById('login-btn');
  if (!pw) { err.textContent = t('login_err_empty'); return; }

  btn.disabled = true; btn.textContent = t('login_btn_checking');
  const h       = await hashPw(pw);
  const familyH = getCorrectHash();
  const adminH  = hasAdminPw() ? ADMIN_PASSWORD_HASH : null;

  if ((adminH && h === adminH) || (familyH && h === familyH)) {
    sessionStorage.setItem('cave_token', h);
    if (remember) localStorage.setItem('cave_token_p', h);

    // If this is the admin password, store an admin token too
    if (adminH && h === adminH) {
      sessionStorage.setItem('cave_admin_token', h);
      if (remember) localStorage.setItem('cave_admin_token_p', h);
    }

    initApp();
  } else {
    err.textContent = t('login_err_wrong');
    document.getElementById('login-pw').value = '';
    document.getElementById('login-pw').focus();
    btn.disabled = false; btn.textContent = t('login_btn');
  }
}

// ── First-time setup (FAMILY_PASSWORD_HASH is still the placeholder) ──────────
async function doSetup() {
  const p1  = document.getElementById('setup-pw1').value;
  const p2  = document.getElementById('setup-pw2').value;
  const err = document.getElementById('setup-err');
  if (p1.length < 4) { err.textContent = t('setup_err_short'); return; }
  if (p1 !== p2)     { err.textContent = t('setup_err_match'); return; }

  const h = await hashPw(p1);
  localStorage.setItem('cave_pw_bootstrap', h);
  sessionStorage.setItem('cave_token', h);

  err.style.color = 'var(--green)';
  err.textContent = t('setup_success');
  setTimeout(initApp, 1100);
}

// ── Logout ────────────────────────────────────────────────────────────────────
function logout() {
  sessionStorage.removeItem('cave_token');
  localStorage.removeItem('cave_token_p');
  sessionStorage.removeItem('cave_admin_token');
  localStorage.removeItem('cave_admin_token_p');
  if (typeof syncTimer !== 'undefined' && syncTimer)  { clearTimeout(syncTimer);  syncTimer  = null; }
  if (typeof slotsTimer !== 'undefined' && slotsTimer) { clearTimeout(slotsTimer); slotsTimer = null; }
  if (typeof syncUnsub === 'function') syncUnsub();
  if (typeof slotsUnsub === 'function') slotsUnsub();
  document.getElementById('app').classList.add('hidden');
  document.getElementById('auth').classList.remove('hidden');
  const lp = document.getElementById('login-pw');
  if (lp) { lp.value = ''; }
  document.getElementById('login-err').textContent = '';
}

// ── Password utilities (admin-only, called from admin settings UI) ─────────────
async function changePassword() {
  const cur = document.getElementById('cpw-cur').value;
  const n1  = document.getElementById('cpw-new1').value;
  const n2  = document.getElementById('cpw-new2').value;
  const err = document.getElementById('cpw-err');
  err.style.color = '#e05555';
  if ((await hashPw(cur)) !== getCorrectHash()) { err.textContent = t('cpw_err_wrong'); return; }
  if (n1.length < 4) { err.textContent = t('cpw_err_short'); return; }
  if (n1 !== n2)     { err.textContent = t('cpw_err_match'); return; }

  const newH = await hashPw(n1);
  err.style.color = 'var(--gold)';
  err.innerHTML = `New hash — paste into <code>FAMILY_PASSWORD_HASH</code> in <code>config.js</code> and push:<br><br>
    <code class="hash-display">${newH}</code>`;
}

async function generateHash() {
  const pw  = document.getElementById('hash-gen-input').value;
  const out = document.getElementById('hash-gen-output');
  if (!pw) { out.innerHTML = ''; return; }
  out.innerHTML = `<code class="hash-display">${await hashPw(pw)}</code>`;
}

// ── Show/hide password toggle ─────────────────────────────────────────────────
function togglePw(id, btn) {
  const inp  = document.getElementById(id);
  const show = inp.type === 'password';
  inp.type   = show ? 'text' : 'password';
  btn.innerHTML = show
    ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>`
    : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`;
}
