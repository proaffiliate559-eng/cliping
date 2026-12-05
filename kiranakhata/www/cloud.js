/* KiranaKhata cloud: login (SMS OTP through Firebase, or mobile number + PIN), per-store sync
 * to Supabase, and the shared barcode catalog. The phone keeps working offline; changes are
 * pushed and pulled when online. */
'use strict';

const SUPABASE_URL = 'https://ogjpelldfhewalxjttxi.supabase.co';
const SUPABASE_KEY = 'sb_publishable_7myfpKVe3vaWI9r77o2k9Q_BgjaJH0c';
// Firebase web config from the Firebase console (Project settings > Your apps > Web app).
// It is public, not a secret. While it is null the app offers PIN login only.
const FIREBASE_CONFIG = null;
const FIREBASE_SDK = 'https://www.gstatic.com/firebasejs/10.14.1';

const cloud = {
  sb: null, user: null, status: 'offline', syncing: false, again: false, timer: 0, lookups: new Map(),
  login: { mode: FIREBASE_CONFIG ? 'otp' : 'pin', step: 'phone', phone: '', busy: false, error: '', resendAt: 0, reset: false },
};

/* ------------------------------------------------------------ row mapping */
// The same mapping is used for hashing local rows and rows from the server, so they compare equal.
const H = (o) => JSON.stringify(o);
const n0 = (v) => (v == null || v === '' ? null : Number(v));
const pRow = (p) => ({ id: p.id, name: p.name, category: p.category || null, mrp: n0(p.mrp), price: Number(p.price) || 0, cost: n0(p.cost), stock: Number(p.stock) || 0, unit: p.unit || null, barcode: p.barcode || null, low: n0(p.low) });
const pFrom = (r) => ({ id: r.id, name: r.name, category: r.category || '', mrp: n0(r.mrp), price: Number(r.price) || 0, cost: n0(r.cost), stock: Number(r.stock) || 0, unit: r.unit || 'pack', barcode: r.barcode || '', low: n0(r.low) });
const bRow = (b) => ({ id: b.id, no: b.no, ts: Number(b.ts), customer: b.customer || null, items: b.items || [], mode: b.mode, subtotal: Number(b.subtotal) || 0, discount: Number(b.discount) || 0, total: Number(b.total) || 0, paid: !!b.paid, paid_mode: b.paidMode || null, paid_ts: b.paidTs ? Number(b.paidTs) : null, cancelled: !!b.cancelled });
const bFrom = (r) => ({ id: r.id, no: r.no, ts: Number(r.ts), customer: r.customer || null, items: r.items || [], mode: r.mode, subtotal: Number(r.subtotal) || 0, discount: Number(r.discount) || 0, total: Number(r.total) || 0, paid: !!r.paid, paidMode: r.paid_mode || null, paidTs: r.paid_ts ? Number(r.paid_ts) : null, cancelled: !!r.cancelled });
const shopRow = () => ({ name: state.shop.name || 'My Kirana Store', counter: state.shop.counter || null, phone: state.shop.phone || null, address: state.shop.address || null, upi: state.shop.upi || null, low_default: Number(state.shop.lowDefault) || 0, seq: state.seq,
  owner_name: state.shop.ownerName || null, shop_type: state.shop.shopType || null, city: state.shop.city || null, area: state.shop.area || null,
  pincode: state.shop.pincode || null, lat: state.shop.lat ?? null, lng: state.shop.lng ?? null, onboarded: !!state.shop.onboarded });

function syncMeta() {
  state.synced = state.synced || {};
  for (const k of ['p', 'b', 'c']) state.synced[k] = state.synced[k] || {};
  state.cursor = state.cursor || {};
  state.tombs = state.tombs || [];
  return state.synced;
}

/* ------------------------------------------------------------------ boot */
async function boot() {
  load();
  syncMeta();
  if (window.supabase && window.supabase.createClient) {
    cloud.sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'kiranakhata:auth' } });
    const { data } = await cloud.sb.auth.getSession();
    cloud.user = data.session ? data.session.user : null;
    cloud.sb.auth.onAuthStateChange((event, session) => {
      cloud.user = session ? session.user : null;
      if (event === 'SIGNED_OUT') { setStatus('offline'); route(); }
    });
  }
  if (cloud.user && !state.storeId) {
    try { await attachStore(); } catch (e) { cloud.login.error = friendlyError(e); }
  }
  route();
  if (cloud.user && state.storeId) { sync(); }
  window.addEventListener('online', () => cloudSchedule(100));
  window.addEventListener('offline', () => setStatus('offline'));
  // Pick up bills and stock changes made on the shop's other phones.
  setInterval(() => { if (!document.hidden) cloudSchedule(0); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) cloudSchedule(300); });
}

const loggedIn = () => !!(cloud.user && state.storeId);

function setStatus(s) {
  if (cloud.status === s) return;
  cloud.status = s;
  if (ui.route === 'home' || ui.route === 'settings') renderHeader();
  const el = document.getElementById('sync-line');
  if (el) el.innerHTML = syncLine();
}

function syncBadge() {
  const s = navigator.onLine ? cloud.status : 'offline';
  const [dot, txt] = {
    ok: ['bg-green', 'Sab save hai'],
    syncing: ['bg-pen animate-pulse', 'Save ho raha…'],
    error: ['bg-red', 'Sync nahi hua'],
    offline: ['bg-amber', 'Offline'],
  }[s] || ['bg-ink-2', ''];
  return `<span role="status" class="shrink-0 inline-flex items-center gap-1.5 text-xs text-ink-2"><span class="w-2 h-2 rounded-full ${dot}"></span>${txt}</span>`;
}

function syncLine() {
  const when = state.lastSync ? `Aakhri sync: ${dayLabel(state.lastSync)} ${timeStr(state.lastSync)}` : 'Abhi sync nahi hua';
  const txt = { ok: 'Sab data cloud me save hai', syncing: 'Sync ho raha hai…', error: 'Sync nahi ho paya, internet dekho', offline: 'Offline hai, net aate hi sync hoga' }[navigator.onLine ? cloud.status : 'offline'];
  return `<span class="font-medium">${txt}</span><span class="text-xs text-ink-2">${when}</span>`;
}

function friendlyError(e) {
  const code = String((e && e.code) || '');
  const m = String((e && (e.message || e.error_description)) || e || '');
  const fb = {
    'auth/invalid-phone-number': 'Ye mobile number sahi nahi lag raha.',
    'auth/missing-phone-number': 'Mobile number daalo.',
    'auth/too-many-requests': 'Is number pe bahut baar OTP maanga gaya. Thodi der baad try karo, ya PIN se login karo.',
    'auth/invalid-verification-code': 'OTP galat hai. SMS dekh ke dobara daalo.',
    'auth/code-expired': 'OTP purana ho gaya. Naya OTP mangao.',
    'auth/session-expired': 'OTP purana ho gaya. Naya OTP mangao.',
    'auth/quota-exceeded': 'Aaj ke SMS ki limit khatam. Abhi PIN se login karo.',
    'auth/operation-not-allowed': 'SMS login abhi chalu nahi hai. Abhi PIN se login karo. (Admin: Firebase me Phone sign-in on karo.)',
    'auth/billing-not-enabled': 'SMS login abhi chalu nahi hai. Abhi PIN se login karo. (Admin: Firebase ka Blaze plan chalu karo.)',
    'auth/unauthorized-domain': 'Is website se SMS login allow nahi hai. (Admin: Firebase me Authorized domains me ye domain jodo.)',
    'auth/captcha-check-failed': 'Robot-check fail ho gaya. Page reload karke dobara try karo.',
    'auth/invalid-app-credential': 'Robot-check fail ho gaya. Page reload karke dobara try karo.',
    'auth/network-request-failed': 'Internet nahi hai. Net chalu karke dobara try karo.',
  }[code];
  if (fb) return fb;
  if (/rate|too many|security purposes/i.test(m)) return 'Bahut baar try kiya. Thodi der baad dobara karo.';
  if (/fetch|network|failed to fetch|dynamically imported/i.test(m)) return 'Internet nahi hai. Net chalu karke dobara try karo.';
  return m || 'Kuch gadbad hui, dobara try karo.';
}

/* ----------------------------------------------------------------- login */
const loginHead = (title, sub) => `
    <div class="pt-6">
      <div class="flex items-center gap-3">
        <span class="stamp w-12 h-12 rounded-full bg-card text-pen flex items-center justify-center font-bold text-[18px]">KK</span>
        <div><p class="font-bold text-[22px] leading-none">KiranaKhata</p><p class="text-sm text-ink-2 mt-1">Dukaan ka hisaab, phone pe</p></div>
      </div>
      <h1 class="text-h1 mt-8">${title}</h1>
      ${sub ? `<p class="text-sm text-ink-2 mt-0.5">${sub}</p>` : ''}
    </div>`;

const loginErr = () => (cloud.login.error ? `<p role="alert" class="rounded bg-red-soft text-red px-3 py-2 text-sm font-medium">${esc(cloud.login.error)}</p>` : '');
const noNet = () => (!cloud.sb ? `<p class="rounded bg-amber-soft text-amber px-3 py-2 text-sm font-medium">Pehli baar login ke liye internet chahiye.</p>` : '');

const phoneInput = (auto) => `
      <label class="flex flex-col gap-1">
        <span class="lbl">Mobile number</span>
        <div class="field flex items-center gap-2 focus-within:border-pen">
          <span class="text-ink-2 font-medium">+91</span>
          <input name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="10" pattern="[6-9][0-9]{9}" required ${auto ? 'autofocus' : ''} value="${esc(cloud.login.phone)}" placeholder="10 ank ka number" aria-label="Mobile number"
            class="w-full bg-transparent border-none p-0 text-[18px] font-medium tabular-nums tracking-wide focus:ring-0 placeholder:text-[16px] placeholder:font-normal placeholder:tracking-normal placeholder:text-ink-2/60">
        </div>
      </label>`;

const pinInput = (name, label, auto) => `
      <label class="flex flex-col gap-1">
        <span class="lbl">${label}</span>
        <input name="${name}" type="password" inputmode="numeric" autocomplete="${name === 'pin' ? 'current-password' : 'new-password'}" maxlength="4" pattern="[0-9]{4}" required ${auto ? 'autofocus' : ''} placeholder="• • • •"
          class="field text-center font-mono text-[22px] tracking-[0.5em] placeholder:tracking-normal">
      </label>`;

const submitBtn = (busy, label, busyLabel, extra = '') => `<button type="submit" ${busy || !cloud.sb ? 'disabled' : ''} ${extra} class="btn-pen mt-1">${busy ? busyLabel : label}</button>`;

function viewLogin() {
  return cloud.login.mode === 'otp' && FIREBASE_CONFIG ? viewLoginOtp() : viewLoginPin();
}

function viewLoginPin() {
  const L = cloud.login;
  if (L.step === 'new') {
    return `${loginHead('Naya account', `+91 ${esc(L.phone)} pe abhi koi account nahi hai. Ek 4 ank ka PIN chuno aur yaad rakhna.`)}
      <form data-form="login-pin" data-action="signup" class="flex flex-col gap-3">
        ${loginErr()}
        ${pinInput('pin', 'Naya PIN', true)}
        ${pinInput('pin2', 'Wahi PIN dobara', false)}
        ${submitBtn(L.busy, 'Account banao', 'Ban raha hai…')}
        <button type="button" data-act="login-change" class="btn-text justify-center">Number badlo</button>
      </form>`;
  }
  const forgot = FIREBASE_CONFIG
    ? `<button type="button" data-act="login-mode" data-v="otp" data-reset="1" class="btn-text">PIN bhool gaye?</button>
       <button type="button" data-act="login-mode" data-v="otp" class="btn-text">OTP se login</button>`
    : `<p class="text-sm text-ink-2">PIN bhool gaye? App ke admin se reset karwao.</p>`;
  return `${loginHead('Login karo', 'Pehli baar? Number aur naya PIN daalo, account ban jayega.')}
    <form data-form="login-pin" data-action="login" class="flex flex-col gap-3">
      ${noNet()}${loginErr()}
      ${phoneInput(!L.phone)}
      ${pinInput('pin', '4 ank ka PIN', !!L.phone)}
      ${submitBtn(L.busy, 'Login', 'Login ho raha hai…')}
    </form>
    <div class="flex items-center justify-between gap-3 -mt-2">${forgot}</div>`;
}

function viewLoginOtp() {
  const L = cloud.login;
  if (L.step === 'otp') {
    const wait = Math.max(0, Math.ceil((L.resendAt - Date.now()) / 1000));
    return `${loginHead('OTP daalo', `+91 ${esc(L.phone)} pe SMS se 6 ank ka OTP aaya hoga.`)}
      <form data-form="login-otp" class="flex flex-col gap-3">
        ${loginErr()}
        <input name="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required autofocus placeholder="• • • • • •" aria-label="OTP"
          class="field text-center font-mono text-[24px] tracking-[0.45em] placeholder:tracking-normal">
        ${submitBtn(L.busy, 'Aage badho', 'Check ho raha hai…')}
        <div class="flex items-center justify-between">
          <button type="button" data-act="login-change" class="btn-text">Number badlo</button>
          <button type="button" data-act="login-resend" ${wait ? 'disabled' : ''} class="btn-text disabled:text-ink-2 tabular-nums" id="resend-btn">${wait ? `Dobara bhejo (${wait}s)` : 'OTP dobara bhejo'}</button>
        </div>
      </form>`;
  }
  if (L.step === 'newpin') {
    return `${loginHead('Naya PIN chuno', 'Agli baar bina OTP ke isi PIN se login kar paoge.')}
      <form data-form="login-newpin" class="flex flex-col gap-3">
        ${loginErr()}
        ${pinInput('pin', 'Naya PIN', true)}
        ${pinInput('pin2', 'Wahi PIN dobara', false)}
        ${submitBtn(L.busy, 'PIN save karo', 'Save ho raha hai…')}
      </form>`;
  }
  return `${loginHead(L.reset ? 'Naya PIN banao' : 'Login karo', L.reset ? 'Number pe OTP aayega, uske baad naya PIN chun lena.' : 'Number daalo, SMS pe OTP aayega. Naya number ho to account apne aap banega.')}
    <form data-form="login-phone" class="flex flex-col gap-3">
      ${noNet()}${loginErr()}
      ${phoneInput(true)}
      ${submitBtn(L.busy, 'OTP bhejo', 'Bhej rahe hain…')}
    </form>
    <div class="flex items-center justify-between gap-3 -mt-2">
      ${L.reset ? '<button type="button" data-act="login-mode" data-v="pin" class="btn-text">Wapas</button>' : '<button type="button" data-act="login-mode" data-v="pin" class="btn-text">PIN se login</button>'}
    </div>`;
}

function rerenderLogin() { if (ui.route === 'login') $('#view').innerHTML = viewLogin(); }

// Shared end of every login path: open the store and land on the right screen.
async function completeLogin(session) {
  const { data, error } = await cloud.sb.auth.setSession({ access_token: session.access_token, refresh_token: session.refresh_token });
  if (error) throw error;
  cloud.user = data.user;
  await attachStore();
  const L = cloud.login;
  L.busy = false; L.step = 'phone'; L.reset = false; L.error = '';
  go('#/home'); // the router sends a new shop to setup first
}

async function callFn(name, body) {
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY },
    body: JSON.stringify(body),
  });
  const j = await res.json().catch(() => ({}));
  return { ok: res.ok, j };
}

async function pinAuth(action, phone, pin) {
  const L = cloud.login;
  L.busy = true; L.error = ''; L.phone = phone; rerenderLogin();
  try {
    const { ok, j } = await callFn('pin-auth', { action, phone, pin });
    if (j.error === 'no_account') { L.busy = false; L.step = 'new'; rerenderLogin(); return; }
    if (j.error === 'exists') { L.busy = false; L.step = 'phone'; L.error = 'Is number pe pehle se account hai. Apna PIN daal ke login karo.'; rerenderLogin(); return; }
    if (j.error === 'no_pin') throw new Error(FIREBASE_CONFIG ? 'Is number pe abhi PIN nahi bana. "OTP se login" dabao.' : 'Is number pe PIN nahi bana. Admin se PIN reset karwao.');
    if (j.error === 'wrong_pin') throw new Error(`PIN galat hai. ${j.left} baar aur try kar sakte ho.`);
    if (j.error === 'locked') throw new Error(`Bahut baar galat PIN. ${j.minutes} minute baad try karo.`);
    if (!ok || !j.access_token) throw new Error(j.error === 'server' ? 'Server me dikkat hai, thodi der baad try karo.' : 'Login nahi ho paya, dobara try karo.');
    await completeLogin(j);
  } catch (e) {
    L.busy = false;
    L.error = /fetch|network/i.test(String(e && e.message)) ? 'Internet nahi hai. Net chalu karke dobara try karo.' : String((e && e.message) || e);
    rerenderLogin();
  }
}

/* SMS OTP: Firebase sends the SMS and checks the code; Supabase function otp-auth turns that into a session. */
let fb = null;
async function firebaseAuth() {
  if (fb) return fb;
  const [{ initializeApp }, A] = await Promise.all([
    import(`${FIREBASE_SDK}/firebase-app.js`),
    import(`${FIREBASE_SDK}/firebase-auth.js`),
  ]);
  const auth = A.getAuth(initializeApp(FIREBASE_CONFIG));
  auth.useDeviceLanguage();
  fb = { A, auth };
  return fb;
}

function resetRecaptcha() {
  try { if (cloud.recaptcha) cloud.recaptcha.clear(); } catch { /* already gone */ }
  cloud.recaptcha = null;
  const box = document.getElementById('recaptcha-box');
  if (box) box.innerHTML = '';
}

async function sendOtp(phone, resend) {
  const L = cloud.login;
  L.busy = true; L.error = ''; L.phone = phone; rerenderLogin();
  try {
    const { A, auth } = await firebaseAuth();
    if (resend) resetRecaptcha();
    if (!cloud.recaptcha) cloud.recaptcha = new A.RecaptchaVerifier(auth, 'recaptcha-box', { size: 'invisible' });
    cloud.confirm = await A.signInWithPhoneNumber(auth, '+91' + phone, cloud.recaptcha);
    L.busy = false; L.step = 'otp'; L.resendAt = Date.now() + 60000;
    rerenderLogin();
    clearInterval(L.tick);
    L.tick = setInterval(() => {
      const b = document.getElementById('resend-btn');
      if (!b || ui.route !== 'login') { clearInterval(L.tick); return; }
      const wait = Math.max(0, Math.ceil((L.resendAt - Date.now()) / 1000));
      b.disabled = !!wait; b.textContent = wait ? `Dobara bhejo (${wait}s)` : 'OTP dobara bhejo';
      if (!wait) clearInterval(L.tick);
    }, 1000);
  } catch (e) {
    resetRecaptcha();
    L.busy = false; L.error = friendlyError(e); rerenderLogin();
  }
}

async function verifyOtp(code) {
  const L = cloud.login;
  L.busy = true; L.error = ''; rerenderLogin();
  try {
    const cred = await cloud.confirm.confirm(code);
    cloud.idToken = await cred.user.getIdToken();
    if (L.reset) { L.busy = false; L.step = 'newpin'; rerenderLogin(); return; }
    await finishOtp(null);
  } catch (e) {
    L.busy = false; L.error = friendlyError(e); rerenderLogin();
  }
}

async function finishOtp(newPin) {
  const L = cloud.login;
  L.busy = true; L.error = ''; rerenderLogin();
  try {
    const { ok, j } = await callFn('otp-auth', newPin ? { idToken: cloud.idToken, newPin } : { idToken: cloud.idToken });
    if (j.error === 'stale') { L.step = 'phone'; throw new Error('Der ho gayi. Naya OTP mangao.'); }
    if (j.error === 'not_configured') { L.mode = 'pin'; L.step = 'phone'; throw new Error('SMS login abhi server pe chalu nahi hua. Abhi PIN se login karo.'); }
    if (!ok || !j.access_token) throw new Error(j.error === 'server' ? 'Server me dikkat hai, thodi der baad try karo.' : 'Login nahi ho paya, dobara OTP mangao.');
    cloud.idToken = null;
    if (fb) fb.A.signOut(fb.auth).catch(() => {}); // the Supabase session is the one that matters
    await completeLogin(j);
    if (newPin) setTimeout(() => toast('Naya PIN save ho gaya'), 400);
  } catch (e) {
    L.busy = false; L.error = friendlyError(e); rerenderLogin();
  }
}

// Find this owner's store (or create it) and line up the phone's local data with it.
async function attachStore() {
  const sb = cloud.sb;
  let { data: store, error } = await sb.from('stores').select('*').maybeSingle();
  if (error) throw error;
  let created = false;
  if (!store) {
    const ins = await sb.from('stores').insert({ name: 'My Kirana Store', seq: 1001 }).select().single();
    if (ins.error) throw ins.error;
    store = ins.data; created = true;
  }
  if (state.storeId !== store.id) {
    const nP = state.products.length, nB = state.bills.length;
    const keepLocal = !state.storeId && created && (nP || nB)
      && confirm(`Is phone me pehle se ${nP} items aur ${nB} bills hain. Inhe apne naye account me save karna hai?\n\n(Cancel = khaali account se shuru karo)`);
    if (!keepLocal) {
      state = freshState(false);
      state.shop.name = 'My Kirana Store';
    }
    state.storeId = store.id;
    state.synced = { p: {}, b: {}, c: {} };
    state.cursor = {}; state.tombs = [];
    if (keepLocal) state.seq = Math.max(state.seq, 1001);
    else applyStoreRow(store);
    // A brand new account pushes this phone's shop details; an existing one takes them from the cloud.
    state.synced.shop = created && keepLocal ? '' : H(shopRow());
    state.lastSync = 0;
    save(true);
  }
  await registerDevice(true);
  await sync();
}

/* ----------------------------------------------------- plan and devices */
function deviceId() {
  let id = localStorage.getItem('kiranakhata:device');
  if (!id) { id = 'd' + uid() + uid(); localStorage.setItem('kiranakhata:device', id); }
  return id;
}
function deviceLabel() {
  const ua = navigator.userAgent;
  const m = ua.match(/Android[^;)]*;\s*([^;)]+?)(?:\s+Build|\))/);
  return (m ? m[1] : /iPhone/.test(ua) ? 'iPhone' : /Windows/.test(ua) ? 'Windows' : 'Phone').slice(0, 40);
}
async function registerDevice(claim) {
  if (!cloud.sb || !navigator.onLine) return;
  const { data, error } = await cloud.sb.rpc('register_device', { p_device: deviceId(), p_label: deviceLabel(), p_claim: !!claim });
  if (error) { console.warn('device', error); return; }
  const was = !!cloud.blocked;
  cloud.blocked = data && data.allowed === false ? data : null;
  if (was !== !!cloud.blocked) route();
}
async function refreshPlan() {
  if (!cloud.sb || !navigator.onLine) return;
  const { data, error } = await cloud.sb.rpc('plan_status');
  if (error || !data) return;
  const before = typeof currentPlan === 'function' ? currentPlan() : '';
  state.plan = { ...data, offset: Date.parse(data.now) - Date.now() };
  save(true);
  if (typeof currentPlan === 'function' && currentPlan() !== before && ['home', 'reports', 'plans'].includes(ui.route)) refresh();
}

function applyStoreRow(r) {
  Object.assign(state.shop, { name: r.name, counter: r.counter || '', phone: r.phone || '', address: r.address || '', upi: r.upi || '', lowDefault: Number(r.low_default),
    ownerName: r.owner_name || '', shopType: r.shop_type || '', city: r.city || '', area: r.area || '', pincode: r.pincode || '',
    lat: r.lat ?? null, lng: r.lng ?? null, onboarded: !!r.onboarded || !!state.shop.onboarded });
  state.seq = Math.max(state.seq || 0, Number(r.seq) || 0);
}

async function logout() {
  if (!confirm('Logout karna hai? Is phone se data hat jayega, cloud me safe rahega.')) return;
  if (navigator.onLine) {
    for (let i = 0; cloud.syncing && i < 50; i++) await new Promise((r) => setTimeout(r, 200));
    await sync();
  }
  const pending = dirtyCounts();
  if (pending && !confirm(`${pending} badlav abhi cloud pe nahi gaye (internet nahi hai). Logout karne se ye kho jayenge. Phir bhi logout?`)) return;
  await cloud.sb.auth.signOut().catch(() => {});
  localStorage.removeItem(KEY);
  state = freshState(false); syncMeta(); save(true);
  cloud.user = null;
  go('#/login');
}

/* ------------------------------------------------------------------ sync */
function cloudSchedule(ms = 1500) {
  if (!loggedIn()) return;
  clearTimeout(cloud.timer);
  cloud.timer = setTimeout(sync, ms);
}

function dirtyCounts() {
  const S = syncMeta();
  return state.products.filter((p) => S.p[p.id] !== H(pRow(p))).length
    + state.bills.filter((b) => S.b[b.id] !== H(bRow(b))).length
    + state.tombs.length + (S.shop !== H(shopRow()) ? 1 : 0);
}

async function sync() {
  if (!loggedIn() || !cloud.sb) return;
  if (cloud.syncing) { cloud.again = true; return; }
  if (!navigator.onLine) { setStatus('offline'); return; }
  cloud.syncing = true; setStatus('syncing');
  try {
    await pushAll();
    const changed = await pullAll();
    await pushCatalog();
    await refreshPlan();
    await registerDevice(false);
    state.lastSync = Date.now();
    save(true);
    setStatus('ok');
    if (changed) softRefresh();
  } catch (e) {
    console.warn('sync failed', e);
    setStatus(navigator.onLine ? 'error' : 'offline');
    if (e && (e.status === 401 || /JWT|not authenticated/i.test(e.message || ''))) { /* session refresh happens automatically */ }
  } finally {
    cloud.syncing = false;
    if (cloud.again) { cloud.again = false; cloudSchedule(500); }
  }
}

async function chunked(rows, fn) { for (let i = 0; i < rows.length; i += 400) await fn(rows.slice(i, i + 400)); }
const must = (res) => { if (res.error) throw res.error; return res.data; };

async function pushAll() {
  const sb = cloud.sb, sid = state.storeId, S = syncMeta();
  // Shop details first: bill numbers live there.
  const sh = H(shopRow());
  if (S.shop !== sh) { must(await sb.from('stores').update(shopRow()).eq('id', sid)); S.shop = sh; }

  const prods = state.products.map((p) => [p, pRow(p)]).filter(([p, r]) => S.p[p.id] !== H(r));
  await chunked(prods, async (part) => {
    must(await sb.from('products').upsert(part.map(([, r]) => ({ ...r, store_id: sid, deleted: false })), { onConflict: 'store_id,id' }));
    part.forEach(([p, r]) => { S.p[p.id] = H(r); });
  });
  if (state.tombs.length) {
    const ids = state.tombs.slice();
    must(await sb.from('products').update({ deleted: true }).eq('store_id', sid).in('id', ids));
    state.tombs = state.tombs.filter((id) => !ids.includes(id));
    ids.forEach((id) => delete S.p[id]);
  }
  const bills = state.bills.map((b) => [b, bRow(b)]).filter(([b, r]) => S.b[b.id] !== H(r));
  await chunked(bills, async (part) => {
    must(await sb.from('bills').upsert(part.map(([, r]) => ({ ...r, store_id: sid })), { onConflict: 'store_id,id' }));
    part.forEach(([b, r]) => { S.b[b.id] = H(r); });
  });
}

async function pullRows(table) {
  const sid = state.storeId, since = state.cursor[table];
  const out = [];
  for (let from = 0; ; from += 1000) {
    let q = cloud.sb.from(table).select('*').eq('store_id', sid).order('updated_at').range(from, from + 999);
    // Small overlap so a row committed a moment late is not skipped; merging twice is harmless.
    if (since) q = q.gt('updated_at', new Date(new Date(since).getTime() - 5000).toISOString());
    const data = must(await q);
    out.push(...data);
    if (data.length < 1000) break;
  }
  if (out.length) state.cursor[table] = out[out.length - 1].updated_at;
  return out;
}

async function pullAll() {
  const S = syncMeta();
  let changed = false;
  const store = must(await cloud.sb.from('stores').select('*').eq('id', state.storeId).maybeSingle());
  if (store) {
    const before = H(shopRow());
    if (S.shop === before) {
      applyStoreRow(store);
      if (state.seq === Number(store.seq)) S.shop = H(shopRow());
      if (H(shopRow()) !== before) changed = true;
    } else {
      state.seq = Math.max(state.seq, Number(store.seq) || 0);
    }
  }

  for (const r of await pullRows('products')) {
    const i = state.products.findIndex((p) => p.id === r.id);
    const local = i >= 0 ? state.products[i] : null;
    if (local && S.p[r.id] !== H(pRow(local))) continue; // local edit not pushed yet wins
    if (r.deleted) {
      if (local) { state.products.splice(i, 1); changed = true; }
      delete S.p[r.id];
      continue;
    }
    const obj = pFrom(r), h = H(pRow(obj));
    if (!local) { state.products.push(obj); changed = true; }
    else if (H(pRow(local)) !== h) { state.products[i] = obj; changed = true; }
    S.p[r.id] = h;
  }

  let billsChanged = false;
  for (const r of await pullRows('bills')) {
    const i = state.bills.findIndex((b) => b.id === r.id);
    const local = i >= 0 ? state.bills[i] : null;
    if (local && S.b[r.id] !== H(bRow(local))) continue;
    const obj = bFrom(r), h = H(bRow(obj));
    if (!local) { state.bills.push(obj); billsChanged = true; }
    else if (H(bRow(local)) !== h) { state.bills[i] = obj; billsChanged = true; }
    S.b[r.id] = h;
  }
  if (billsChanged) { state.bills.sort((a, b) => b.ts - a.ts); changed = true; }
  return changed;
}

// Share barcode, name and MRP with every store, so the next shop scanning it gets them filled in.
async function pushCatalog() {
  const S = syncMeta();
  let n = 0;
  for (const p of state.products) {
    if (!p.barcode || !p.name) continue;
    const key = H([p.barcode, p.name, p.mrp || p.price, p.unit, p.category]);
    if (S.c[p.id] === key) continue;
    const res = await cloud.sb.rpc('contribute_catalog', { p_barcode: p.barcode, p_name: p.name, p_mrp: Number(p.mrp || p.price) || null, p_unit: p.unit || null, p_category: p.category || null });
    if (res.error) throw res.error;
    S.c[p.id] = key;
    if (++n >= 60) { cloud.again = true; break; } // the rest go in the next round
  }
}

function softRefresh() {
  const a = document.activeElement;
  if (sheet.open || (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) return;
  if (ui.route === 'scan') { renderScanResult(); renderHeader(); renderNav(); return; }
  if (ui.route !== 'login') refresh();
}

async function cloudWipe() {
  if (!loggedIn()) return true;
  if (!navigator.onLine) { toast('Sab mitane ke liye internet chahiye'); return false; }
  try {
    must(await cloud.sb.from('products').delete().eq('store_id', state.storeId));
    must(await cloud.sb.from('bills').delete().eq('store_id', state.storeId));
    return true;
  } catch (e) { toast(friendlyError(e)); return false; }
}

/* --------------------------------------------------------- catalog lookup */
function barcodeVariants(code) {
  const v = [code];
  if (code.length === 13 && code[0] === '0') v.push(code.slice(1));
  if (code.length === 12) v.push('0' + code);
  return v;
}

// Look up a barcode the shop does not have yet: shared catalog first (name + MRP), then Open Food Facts (name only).
async function lookupBarcode(code) {
  if (cloud.lookups.has(code)) return cloud.lookups.get(code);
  let found = null;
  if (cloud.sb && loggedIn() && navigator.onLine) {
    try {
      const data = must(await cloud.sb.from('catalog').select('barcode,name,mrp,unit,category,contributions').in('barcode', barcodeVariants(code)).limit(1));
      if (data && data[0]) found = { source: 'catalog', name: data[0].name, mrp: data[0].mrp == null ? null : Number(data[0].mrp), unit: data[0].unit || '', category: data[0].category || '', stores: data[0].contributions };
    } catch { /* fall through */ }
  }
  if (!found && navigator.onLine) {
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4500);
      const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=product_name,product_name_en,brands,quantity`, { signal: ctrl.signal });
      clearTimeout(t);
      const j = await res.json();
      const p = j && j.status === 1 ? j.product : null;
      let name = p && (p.product_name_en || p.product_name || '').trim();
      if (name) {
        const brand = String(p.brands || '').split(',')[0].trim();
        if (brand && !name.toLowerCase().includes(brand.toLowerCase())) name = `${brand} ${name}`;
        const qty = String(p.quantity || '').replace(/\s*(℮|e)$/i, '').trim();
        if (qty && !name.replace(/\s+/g, '').toLowerCase().includes(qty.replace(/\s+/g, '').toLowerCase())) name += ` ${qty}`;
        found = { source: 'openfoodfacts', name: name.slice(0, 80), mrp: null, unit: '', category: '' };
      }
    } catch { /* offline or not found */ }
  }
  if (found || navigator.onLine) cloud.lookups.set(code, found);
  return found;
}
