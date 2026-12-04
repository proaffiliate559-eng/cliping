/* KiranaKhata cloud: mobile OTP login, per-store sync to Supabase, and the shared barcode catalog.
 * The phone keeps working offline from localStorage; changes are pushed and pulled when online. */
'use strict';

const SUPABASE_URL = 'https://ogjpelldfhewalxjttxi.supabase.co';
const SUPABASE_KEY = 'sb_publishable_7myfpKVe3vaWI9r77o2k9Q_BgjaJH0c';
// 'pin' = mobile number + 4-digit PIN (works without an SMS provider).
// Switch to 'otp' once Phone login with an SMS provider is enabled in Supabase; accounts carry over.
const AUTH_MODE = 'pin';

const cloud = { sb: null, user: null, status: 'offline', syncing: false, again: false, timer: 0, lookups: new Map(), login: { step: 'phone', phone: '', busy: false, error: '', resendAt: 0 } };

/* ------------------------------------------------------------ row mapping */
// The same mapping is used for hashing local rows and rows from the server, so they compare equal.
const H = (o) => JSON.stringify(o);
const n0 = (v) => (v == null || v === '' ? null : Number(v));
const pRow = (p) => ({ id: p.id, name: p.name, category: p.category || null, mrp: n0(p.mrp), price: Number(p.price) || 0, stock: Number(p.stock) || 0, unit: p.unit || null, barcode: p.barcode || null, low: n0(p.low) });
const pFrom = (r) => ({ id: r.id, name: r.name, category: r.category || '', mrp: n0(r.mrp), price: Number(r.price) || 0, stock: Number(r.stock) || 0, unit: r.unit || 'pack', barcode: r.barcode || '', low: n0(r.low) });
const bRow = (b) => ({ id: b.id, no: b.no, ts: Number(b.ts), customer: b.customer || null, items: b.items || [], mode: b.mode, subtotal: Number(b.subtotal) || 0, discount: Number(b.discount) || 0, total: Number(b.total) || 0, paid: !!b.paid, paid_mode: b.paidMode || null, paid_ts: b.paidTs ? Number(b.paidTs) : null, cancelled: !!b.cancelled });
const bFrom = (r) => ({ id: r.id, no: r.no, ts: Number(r.ts), customer: r.customer || null, items: r.items || [], mode: r.mode, subtotal: Number(r.subtotal) || 0, discount: Number(r.discount) || 0, total: Number(r.total) || 0, paid: !!r.paid, paidMode: r.paid_mode || null, paidTs: r.paid_ts ? Number(r.paid_ts) : null, cancelled: !!r.cancelled });
const shopRow = () => ({ name: state.shop.name || 'My Kirana Store', counter: state.shop.counter || null, phone: state.shop.phone || null, address: state.shop.address || null, upi: state.shop.upi || null, low_default: Number(state.shop.lowDefault) || 0, seq: state.seq });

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
  if (!navigator.onLine) return badge(`${icon('cloud_off', 'text-label-sm')} Offline`, 'warning');
  return {
    ok: badge(`${icon('cloud_done', 'text-label-sm')} Synced`),
    syncing: badge(`${icon('sync', 'text-label-sm')} Syncing`, 'neutral'),
    error: badge(`${icon('sync_problem', 'text-label-sm')} Sync error`, 'error'),
    offline: badge(`${icon('cloud_off', 'text-label-sm')} Offline`, 'warning'),
  }[cloud.status] || '';
}

function syncLine() {
  const when = state.lastSync ? `Last sync: ${dayLabel(state.lastSync)} ${timeStr(state.lastSync)}` : 'Abhi sync nahi hua';
  const txt = { ok: 'Sab data cloud me safe hai', syncing: 'Sync ho raha hai…', error: 'Sync nahi ho paya, internet check karo', offline: 'Offline: internet aate hi sync hoga' }[navigator.onLine ? cloud.status : 'offline'];
  return `<span class="font-label text-label-lg text-light-on-surface">${txt}</span><span class="font-body text-body-sm text-light-on-surface-variant">${when}</span>`;
}

function friendlyError(e) {
  const m = String((e && (e.message || e.error_description)) || e || '');
  if (/phone.*provider|unsupported phone|sms/i.test(m)) return 'SMS service abhi chalu nahi hai. App ke admin ko batao (Supabase me Phone login setup karna hai).';
  if (/expired|invalid.*otp|token has expired|invalid/i.test(m)) return 'OTP galat hai ya expire ho gaya. Dobara bhejo.';
  if (/rate|too many|security purposes/i.test(m)) return 'Bahut baar try kiya. Thodi der baad dobara karo.';
  if (/fetch|network|failed to fetch/i.test(m)) return 'Internet nahi hai. Net chalu karke dobara try karo.';
  return m || 'Kuch gadbad hui, dobara try karo.';
}

/* ----------------------------------------------------------------- login */
const loginHead = () => `
    <div class="flex flex-col items-center text-center gap-gutter-md pt-gutter-xl">
      <div class="w-16 h-16 rounded-lg bg-light-primary text-light-on-primary flex items-center justify-center">${icon('storefront', 'text-headline-lg', true)}</div>
      <h1 class="font-display text-display-lg-mobile text-light-on-surface">KiranaKhata</h1>
      <p class="font-body text-body-md text-light-on-surface-variant">Stock, billing aur udhar. Sab data aapke account me safe.</p>
    </div>`;

const pinInput = (name, label, auto) => `
      <label class="flex flex-col gap-gutter-xs">
        <span class="font-label text-label-md text-light-on-surface-variant">${label}</span>
        <input name="${name}" type="password" inputmode="numeric" autocomplete="${name === 'pin' ? 'current-password' : 'new-password'}" maxlength="4" pattern="[0-9]{4}" required ${auto ? 'autofocus' : ''} placeholder="••••"
          class="w-full min-h-[56px] rounded bg-light-surface-container-lowest border border-light-outline-variant/60 px-gutter-md text-center font-mono text-[24px] tracking-[0.6em] focus:border-light-primary focus:ring-1 focus:ring-light-primary">
      </label>`;

function viewLoginPin() {
  const L = cloud.login;
  const err = L.error ? `<p role="alert" class="rounded bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-sm font-body text-body-md">${esc(L.error)}</p>` : '';
  const noClient = !cloud.sb ? `<p class="rounded bg-warning-container text-on-warning-container px-gutter-md py-gutter-sm font-body text-body-md">Pehli baar login ke liye internet chahiye.</p>` : '';
  if (L.step === 'new') {
    return `${loginHead()}
      <form data-form="login-pin" data-action="signup" class="rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div><h2 class="font-title text-title-lg">Naya account banao</h2>
        <p class="font-body text-body-sm text-light-on-surface-variant tabular-nums">+91 ${esc(L.phone)} pe abhi koi account nahi hai. Apna 4 ank ka PIN banao aur yaad rakho.</p></div>
        ${err}
        ${pinInput('pin', 'Naya PIN', true)}
        ${pinInput('pin2', 'PIN dobara daalo', false)}
        <button type="submit" ${L.busy ? 'disabled' : ''} class="min-h-[48px] rounded bg-light-primary text-light-on-primary font-label text-label-lg disabled:opacity-60">${L.busy ? 'Account ban raha hai…' : 'Account Banao'}</button>
        <button type="button" data-act="login-change" class="font-label text-label-md text-light-primary min-h-[40px]">Number badlo</button>
      </form>`;
  }
  return `${loginHead()}
    <form data-form="login-pin" data-action="login" class="rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <div><h2 class="font-title text-title-lg">Mobile number aur PIN se login</h2>
      <p class="font-body text-body-sm text-light-on-surface-variant">Pehli baar? Number aur naya PIN daalo, account ban jayega.</p></div>
      ${noClient}${err}
      <label class="flex flex-col gap-gutter-xs">
        <span class="font-label text-label-md text-light-on-surface-variant">Mobile number</span>
        <div class="flex items-center gap-gutter-sm min-h-[56px] rounded bg-light-surface-container-lowest border border-light-outline-variant/60 px-gutter-md focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">
          <span class="font-title text-title-md text-light-on-surface-variant">+91</span>
          <input name="phone" type="tel" inputmode="numeric" autocomplete="username" maxlength="10" pattern="[6-9][0-9]{9}" required ${L.phone ? '' : 'autofocus'} value="${esc(L.phone)}" placeholder="98XXXXXXXX" aria-label="Mobile number"
            class="w-full bg-transparent border-none p-0 font-title text-title-lg tabular-nums tracking-wider focus:ring-0">
        </div>
      </label>
      ${pinInput('pin', '4 ank ka PIN', !!L.phone)}
      <button type="submit" ${L.busy || !cloud.sb ? 'disabled' : ''} class="min-h-[48px] rounded bg-light-primary text-light-on-primary font-label text-label-lg disabled:opacity-60">${L.busy ? 'Login ho raha hai…' : 'Login'}</button>
    </form>
    <p class="font-body text-body-sm text-light-on-surface-variant text-center">PIN bhool gaye? App admin se PIN reset karwao.<br>Login ke baad app bina internet ke bhi chalta hai.</p>`;
}

async function pinAuth(action, phone, pin) {
  const L = cloud.login;
  L.busy = true; L.error = ''; L.phone = phone; rerenderLogin();
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/pin-auth`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY },
      body: JSON.stringify({ action, phone, pin }),
    });
    const j = await res.json().catch(() => ({}));
    if (j.error === 'no_account') { L.busy = false; L.step = 'new'; rerenderLogin(); return; }
    if (j.error === 'exists') { L.busy = false; L.step = 'phone'; L.error = 'Is number pe pehle se account hai. Apna PIN daal ke login karo.'; rerenderLogin(); return; }
    if (j.error === 'wrong_pin') throw new Error(`PIN galat hai. ${j.left} try aur baaki hain.`);
    if (j.error === 'locked') throw new Error(`Bahut baar galat PIN. ${j.minutes} minute baad try karo.`);
    if (!res.ok || !j.access_token) throw new Error(j.error === 'server' ? 'Server me dikkat hai, thodi der baad try karo.' : 'Login nahi ho paya, dobara try karo.');
    const { data, error } = await cloud.sb.auth.setSession({ access_token: j.access_token, refresh_token: j.refresh_token });
    if (error) throw error;
    cloud.user = data.user;
    await attachStore();
    L.busy = false; L.step = 'phone';
    go(state.shop.name === 'My Kirana Store' ? '#/settings' : '#/home');
    if (state.shop.name === 'My Kirana Store') setTimeout(() => toast('Swagat hai! Pehle apni dukaan ka naam aur UPI ID daalo.', 3500), 300);
  } catch (e) {
    L.busy = false;
    L.error = /fetch|network/i.test(String(e && e.message)) ? 'Internet nahi hai. Net chalu karke dobara try karo.' : String((e && e.message) || e);
    rerenderLogin();
  }
}

function viewLogin() {
  if (AUTH_MODE === 'pin') return viewLoginPin();
  const L = cloud.login;
  const err = L.error ? `<p role="alert" class="rounded bg-light-error-container text-light-on-error-container px-gutter-md py-gutter-sm font-body text-body-md">${esc(L.error)}</p>` : '';
  const noClient = !cloud.sb ? `<p class="rounded bg-warning-container text-on-warning-container px-gutter-md py-gutter-sm font-body text-body-md">Pehli baar login ke liye internet chahiye.</p>` : '';
  const head = `
    <div class="flex flex-col items-center text-center gap-gutter-md pt-gutter-xl">
      <div class="w-16 h-16 rounded-lg bg-light-primary text-light-on-primary flex items-center justify-center">${icon('storefront', 'text-headline-lg', true)}</div>
      <h1 class="font-display text-display-lg-mobile text-light-on-surface">KiranaKhata</h1>
      <p class="font-body text-body-md text-light-on-surface-variant">Stock, billing aur udhar. Sab data aapke account me safe.</p>
    </div>`;
  if (L.step === 'otp') {
    const wait = Math.max(0, Math.ceil((L.resendAt - Date.now()) / 1000));
    return `${head}
      <form data-form="login-otp" class="rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <div><h2 class="font-title text-title-lg">OTP daalo</h2>
        <p class="font-body text-body-sm text-light-on-surface-variant tabular-nums">+91 ${esc(L.phone)} pe 6 ank ka OTP bheja hai</p></div>
        ${err}
        <input name="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required autofocus placeholder="••••••" aria-label="OTP"
          class="w-full min-h-[56px] rounded bg-light-surface-container-lowest border border-light-outline-variant/60 px-gutter-md text-center font-mono text-[24px] tracking-[0.5em] focus:border-light-primary focus:ring-1 focus:ring-light-primary">
        <button type="submit" ${L.busy ? 'disabled' : ''} class="min-h-[48px] rounded bg-light-primary text-light-on-primary font-label text-label-lg disabled:opacity-60">${L.busy ? 'Check ho raha hai…' : 'Verify & Login'}</button>
        <div class="flex items-center justify-between">
          <button type="button" data-act="login-change" class="font-label text-label-md text-light-primary min-h-[40px]">Number badlo</button>
          <button type="button" data-act="login-resend" ${wait ? 'disabled' : ''} class="font-label text-label-md text-light-primary min-h-[40px] disabled:text-light-on-surface-variant tabular-nums" id="resend-btn">${wait ? `Dobara bhejo (${wait}s)` : 'OTP dobara bhejo'}</button>
        </div>
      </form>`;
  }
  return `${head}
    <form data-form="login-phone" class="rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <div><h2 class="font-title text-title-lg">Mobile number se login</h2>
      <p class="font-body text-body-sm text-light-on-surface-variant">Naya account apne aap ban jayega</p></div>
      ${noClient}${err}
      <div class="flex items-center gap-gutter-sm min-h-[56px] rounded bg-light-surface-container-lowest border border-light-outline-variant/60 px-gutter-md focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">
        <span class="font-title text-title-md text-light-on-surface-variant">+91</span>
        <input name="phone" type="tel" inputmode="numeric" autocomplete="tel-national" maxlength="10" pattern="[6-9][0-9]{9}" required autofocus value="${esc(L.phone)}" placeholder="98XXXXXXXX" aria-label="Mobile number"
          class="w-full bg-transparent border-none p-0 font-title text-title-lg tabular-nums tracking-wider focus:ring-0">
      </div>
      <button type="submit" ${L.busy || !cloud.sb ? 'disabled' : ''} class="min-h-[48px] rounded bg-light-primary text-light-on-primary font-label text-label-lg disabled:opacity-60">${L.busy ? 'Bhej raha hoon…' : 'Send OTP'}</button>
    </form>
    <p class="font-body text-body-sm text-light-on-surface-variant text-center">Login ke baad app bina internet ke bhi chalta hai.</p>`;
}

function rerenderLogin() { if (ui.route === 'login') $('#view').innerHTML = viewLogin(); }

async function sendOtp(phone) {
  const L = cloud.login;
  L.busy = true; L.error = ''; L.phone = phone; rerenderLogin();
  const { error } = await cloud.sb.auth.signInWithOtp({ phone: '+91' + phone }).catch((e) => ({ error: e }));
  L.busy = false;
  if (error) { L.error = friendlyError(error); rerenderLogin(); return; }
  L.step = 'otp'; L.resendAt = Date.now() + 60000;
  rerenderLogin();
  clearInterval(L.tick);
  L.tick = setInterval(() => {
    const b = document.getElementById('resend-btn');
    if (!b || ui.route !== 'login') { clearInterval(L.tick); return; }
    const wait = Math.max(0, Math.ceil((L.resendAt - Date.now()) / 1000));
    b.disabled = !!wait; b.textContent = wait ? `Dobara bhejo (${wait}s)` : 'OTP dobara bhejo';
    if (!wait) clearInterval(L.tick);
  }, 1000);
}

async function verifyOtp(token) {
  const L = cloud.login;
  L.busy = true; L.error = ''; rerenderLogin();
  try {
    const { data, error } = await cloud.sb.auth.verifyOtp({ phone: '+91' + L.phone, token, type: 'sms' });
    if (error) throw error;
    cloud.user = data.user;
    await attachStore();
    L.busy = false; L.step = 'phone';
    go(state.shop.name === 'My Kirana Store' ? '#/settings' : '#/home');
    if (state.shop.name === 'My Kirana Store') setTimeout(() => toast('Swagat hai! Pehle apni dukaan ka naam aur UPI ID daalo.', 3500), 300);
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
  await sync();
}

function applyStoreRow(r) {
  Object.assign(state.shop, { name: r.name, counter: r.counter || '', phone: r.phone || '', address: r.address || '', upi: r.upi || '', lowDefault: Number(r.low_default) });
  state.seq = Math.max(state.seq || 0, Number(r.seq) || 0);
}

async function logout() {
  if (!confirm('Logout karna hai? Is phone se data hat jayega (cloud me safe rahega).')) return;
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
  if (!navigator.onLine) { toast('Fresh Start ke liye internet chahiye'); return false; }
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
