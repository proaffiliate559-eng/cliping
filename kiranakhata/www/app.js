/* KiranaKhata: stock, billing, udhar and barcode scanner for a kirana shop.
 * Works offline from the phone's storage; cloud.js syncs it to the shop's account. */
'use strict';

/* ---------------------------------------------------------------- helpers */
const KEY = 'kiranakhata:v1';
const $ = (s, r = document) => r.querySelector(s);
const nf = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const rs = (n) => '₹' + nf.format(Math.round((Number(n) || 0) * 100) / 100);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const num = (v, d = 0) => { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return Number.isFinite(n) ? n : d; };
const dayKey = (ts) => { const d = new Date(ts); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const timeStr = (ts) => new Date(ts).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s?(am|pm)$/i, (m) => ' ' + m.trim().toLowerCase());
const dateStr = (ts) => new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const WEEK = ['Ravivar', 'Somvar', 'Mangalvar', 'Budhvar', 'Guruvar', 'Shukravar', 'Shanivar'];
const longDate = (ts) => { const d = new Date(ts); return `${WEEK[d.getDay()]}, ${d.getDate()} ${d.toLocaleDateString('en-IN', { month: 'short' })}`; };
const dayLabel = (ts) => {
  const k = dayKey(ts);
  if (k === dayKey(Date.now())) return 'Aaj';
  if (k === dayKey(Date.now() - 864e5)) return 'Kal';
  return longDate(ts);
};
// Plural for English units only ("2 packs", "3 kg"); Hinglish words stay as they are.
const pl = (n, word) => `${nf.format(n)} ${word}${n === 1 ? '' : /(ch|sh|x)$/.test(word) ? 'es' : /^(kg|g|litre|dozen|bill|item)$/.test(word) ? '' : 's'}`;
const MODE = { UPI: 'UPI', Cash: 'Nakad', Udhar: 'Udhar' };
const icon = (name, cls = 'text-[22px]', fill = false) =>
  `<span class="material-symbols-outlined ${cls}${fill ? ' icon-fill' : ''}" aria-hidden="true">${name}</span>`;
const initials = (name) => String(name || 'K').trim().split(/\s+/).filter((w) => /^[a-z0-9]/i.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'K';

/* ------------------------------------------------------------------- data */
const CATEGORIES = ['Atta & Dal', 'Oil & Dairy', 'Beverages', 'Biscuits & Snacks', 'Masale', 'Household'];

function demoProducts() {
  const rows = [
    ['Aashirvaad Atta 5kg', 'Atta & Dal', 260, 245, 3, 'pack', '890172512011'],
    ['Tata Salt 1kg', 'Masale', 28, 28, 24, 'pack', '890404390101'],
    ['Fortune Sunlite Oil 1L', 'Oil & Dairy', 155, 148, 2, 'pouch', '890600728014'],
    ['Tata Tea Gold 500g', 'Beverages', 310, 295, 0, 'pack', '890103065432'],
    ['Amul Taaza Milk 1L', 'Oil & Dairy', 56, 54, 18, 'pouch', '890126200101'],
    ['Parle-G Gold 250g', 'Biscuits & Snacks', 25, 25, 40, 'pack', '890171912345'],
    ['Toor Dal 1kg', 'Atta & Dal', 160, 150, 12, 'kg', ''],
    ['Maggi Noodles 70g', 'Biscuits & Snacks', 14, 14, 4, 'pack', '890105800321'],
    ['Surf Excel Easy Wash 1kg', 'Household', 140, 135, 6, 'pack', '890103010562'],
    ['Everest Haldi 100g', 'Masale', 38, 36, 9, 'pack', '890211200704'],
  ];
  // Turn the 12-digit codes into valid EAN-13 by adding the check digit.
  const ean = (d) => { if (d.length !== 12) return d; let s = 0; for (let i = 0; i < 12; i++) s += +d[i] * (i % 2 ? 3 : 1); return d + ((10 - (s % 10)) % 10); };
  return rows.map(([name, category, mrp, price, stock, unit, barcode]) => ({ id: uid(), name, category, mrp, price, stock, unit, barcode: ean(barcode), low: null }));
}

function demoBills(products) {
  const p = (n) => products.find((x) => x.name.startsWith(n));
  const line = (n, qty) => { const x = p(n); return { pid: x.id, name: x.name, price: x.price, qty }; };
  const now = Date.now();
  const mk = (no, minsAgo, name, phone, mode, items, paid = true) => {
    const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
    return { id: uid(), no, ts: now - minsAgo * 6e4, customer: name ? { name, phone } : null, items, mode, discount: 0, subtotal, total: subtotal, paid };
  };
  return [
    mk(1042, 24, 'Sharma Ji', '', 'UPI', [line('Aashirvaad', 1), line('Tata Salt', 2), line('Amul', 4), line('Parle', 6)]),
    mk(1041, 48, '', '', 'Cash', [line('Toor', 1), line('Maggi', 4)]),
    mk(1040, 90, 'Verma Family', '', 'UPI', [line('Fortune', 3), line('Tata Tea', 2), line('Surf', 2), line('Everest', 4)]),
    mk(1039, 60 * 24 + 30, 'Mishra Ji', '', 'Udhar', [line('Aashirvaad', 2), line('Fortune', 1)], false),
    mk(1038, 60 * 24 + 80, '', '', 'Cash', [line('Parle', 10), line('Amul', 6)]),
    mk(1037, 60 * 24 + 150, 'Khan Sahab', '', 'UPI', [line('Tata Tea', 1), line('Toor', 3), line('Everest', 2)]),
  ];
}

const newCart = () => ({ items: [], customer: null, mode: 'UPI', discount: 0 });

function freshState(withDemo) {
  const products = withDemo ? demoProducts() : [];
  return {
    v: 1,
    shop: { name: withDemo ? 'Gupta Kirana Store' : '', counter: 'Counter 1', phone: '', address: '', upi: '', lowDefault: 5,
      ownerName: '', shopType: '', city: '', area: '', pincode: '', lat: null, lng: null, onboarded: !!withDemo },
    products,
    bills: withDemo ? demoBills(products) : [],
    seq: 1043,
    cart: newCart(),
    autoAdd: false,
  };
}

let state;
function load() {
  try { state = JSON.parse(localStorage.getItem(KEY)); } catch { state = null; }
  if (!state || !Array.isArray(state.products)) { state = freshState(false); save(true); }
  state.cart = state.cart || newCart();
  const hadFlag = state.shop && 'onboarded' in state.shop;
  state.shop = Object.assign(freshState(false).shop, state.shop || {});
  // Phones that used the app before setup existed already have a shop running.
  if (!hadFlag) state.shop.onboarded = state.products.length > 0 || state.bills.length > 0;
}
function save(noSync) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { toast('Phone ki storage bhar gayi hai, data save nahi hua'); }
  if (!noSync && typeof cloudSchedule === 'function') cloudSchedule();
}

const product = (id) => state.products.find((p) => p.id === id);
const lowAt = (p) => (p.low ?? state.shop.lowDefault);
const stockStatus = (p) => (p.stock <= 0 ? 'out' : p.stock <= lowAt(p) ? 'low' : 'ok');
const normCode = (c) => String(c || '').trim().replace(/\s+/g, '');
// EAN-13 scanners may report a 12-digit UPC with a leading zero, so treat those as equal.
function codesMatch(a, b) {
  a = normCode(a); b = normCode(b);
  return !!a && !!b && (a === b || '0' + a === b || a === '0' + b);
}
const findByBarcode = (code) => state.products.find((p) => codesMatch(p.barcode, code)) || null;
const activeBills = () => state.bills.filter((b) => !b.cancelled);
const unitsOf = (items) => items.reduce((s, i) => s + i.qty, 0);
function cartTotals() {
  const subtotal = state.cart.items.reduce((s, i) => s + i.price * i.qty, 0);
  const discount = Math.min(state.cart.discount || 0, subtotal);
  return { subtotal, discount, total: Math.max(0, subtotal - discount), units: unitsOf(state.cart.items) };
}
const stockText = (p) => (p.stock <= 0 ? 'Khatam' : `${nf.format(p.stock)} ${p.unit} bache`);

/* --------------------------------------------------------------- UI shell */
const ui = { route: 'home', query: {}, invFilter: 'all', invQuery: '', billsFilter: 'all', billsQuery: '' };

function toast(msg, ms = 2200) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

// Small coloured word, the way a shopkeeper would underline something in the register.
const badge = (text, kind = 'success') => {
  const cls = { success: 'bg-green-soft text-green', warning: 'bg-amber-soft text-amber', error: 'bg-red-soft text-red', neutral: 'bg-pen-soft text-pen' }[kind];
  return `<span class="shrink-0 inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-xs font-semibold ${cls}">${text}</span>`;
};

function renderHeader() {
  const cartN = state.cart.items.length;
  const map = {
    home: [longDate(Date.now()), syncBadge()],
    inventory: ['Maal ki list', ''],
    invoice: [`Bill #${state.seq} · ${timeStr(Date.now())}`, cartN ? `<span class="text-sm text-ink-2 tabular-nums">${pl(cartN, 'item')}</span>` : ''],
    scan: ['Barcode scan', `<button data-act="torch" type="button" aria-label="Torch" class="w-10 h-10 rounded-full flex items-center justify-center text-ink active:bg-line">${icon(scan.torch ? 'flashlight_off' : 'flashlight_on')}</button>`],
    bills: ['Bill aur udhar', ''],
    settings: ['Dukaan ki settings', syncBadge()],
    login: ['', ''],
    reports: ['Dukaan ka hisaab', syncBadge()],
    plans: ['Plan aur payment', ''],
  };
  const [sub, right] = map[ui.route] || map.home;
  $('#topbar').innerHTML = `
    <button type="button" data-act="go" data-to="#/settings" class="flex items-center gap-3 text-left min-w-0" aria-label="Dukaan ki settings">
      <span class="stamp w-10 h-10 shrink-0 rounded-full bg-card text-pen flex items-center justify-center font-bold text-[15px] tracking-tight">${esc(initials(state.shop.name))}</span>
      <span class="min-w-0">
        <span class="block font-bold text-[17px] leading-tight truncate">${esc(state.shop.name || 'Meri Dukaan')}</span>
        <span class="block text-xs text-ink-2 truncate tabular-nums">${sub}</span>
      </span>
    </button>${right}`;
}

function renderNav() {
  const hide = ['login', 'setup', 'blocked'].includes(ui.route);
  $('#bottomnav').classList.toggle('hidden', hide);
  $('#topbar').classList.toggle('hidden', hide);
  const tabs = [['home', 'storefront', 'Dukaan'], ['inventory', 'inventory_2', 'Maal'], ['invoice', 'receipt_long', 'Bill'], ['scan', 'barcode_scanner', 'Scan']];
  const cartN = state.cart.items.length;
  $('#bottomnav').innerHTML = tabs.map(([r, ic, label]) => {
    const on = ui.route === r || (r === 'home' && ['bills', 'settings', 'reports', 'plans'].includes(ui.route));
    const dot = r === 'invoice' && cartN && ui.route !== 'invoice'
      ? `<span class="absolute -top-1 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-red text-white text-[10.5px] font-bold leading-[17px] text-center tabular-nums">${cartN}</span>` : '';
    return `<a href="#/${r}" ${on ? 'aria-current="page"' : ''} class="relative flex flex-col items-center justify-center gap-0.5 pt-2 pb-1 min-h-[54px] ${on ? 'text-pen' : 'text-ink-2'}">
      ${on ? '<span class="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[3px] rounded-b bg-pen"></span>' : ''}
      <span class="relative">${icon(ic, 'text-[23px]', on)}${dot}</span>
      <span class="text-xs ${on ? 'font-semibold' : 'font-medium'}">${label}</span></a>`;
  }).join('');
}

/* ----------------------------------------------------------- bottom sheet */
const sheet = { open: false, pushed: false, popResolve: null };

function openSheet(title, body, onMount) {
  const root = $('#sheet-root');
  const replacing = sheet.open;
  root.innerHTML = `
    <div class="sheet-backdrop fixed inset-0 z-40 bg-ink/40 ${replacing ? 'open' : ''}" data-act="sheet-close"></div>
    <div class="sheet-panel ${replacing ? 'open' : ''} fixed bottom-0 left-0 right-0 z-50 max-w-[430px] mx-auto bg-paper rounded-t-xl max-h-[92vh] overflow-y-auto border-t border-line" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sticky top-0 z-10 bg-paper px-page-margin pt-2 pb-2 border-b border-line">
        <div class="mx-auto w-9 h-1 rounded-full bg-line-strong mb-2"></div>
        <div class="flex items-center justify-between gap-2">
          <h2 class="text-h1">${esc(title)}</h2>
          <button type="button" data-act="sheet-close" aria-label="Band karo" class="w-10 h-10 -mr-2 rounded-full flex items-center justify-center text-ink-2 active:bg-line">${icon('close')}</button>
        </div>
      </div>
      <div class="px-page-margin pt-4 flex flex-col gap-4" style="padding-bottom:max(24px, env(safe-area-inset-bottom))">${body}</div>
    </div>`;
  sheet.open = true;
  if (!sheet.pushed) { history.pushState({ kkSheet: true }, '', location.href); sheet.pushed = true; }
  requestAnimationFrame(() => root.querySelectorAll('.sheet-backdrop,.sheet-panel').forEach((el) => el.classList.add('open')));
  const panel = root.querySelector('.sheet-panel');
  if (onMount) onMount(panel);
  const first = panel.querySelector('[autofocus]');
  if (first) setTimeout(() => first.focus(), 230);
}

function closeSheet(fromPop = false) {
  return new Promise((resolve) => {
    if (!sheet.open) return resolve();
    const root = $('#sheet-root');
    root.querySelectorAll('.sheet-backdrop,.sheet-panel').forEach((el) => el.classList.add('closing'));
    const nodes = root.innerHTML;
    setTimeout(() => { if (root.innerHTML === nodes) root.innerHTML = ''; }, 160);
    sheet.open = false;
    if (sheet.pushed && !fromPop) {
      sheet.pushed = false; sheet.popResolve = resolve; history.back();
      setTimeout(() => { if (sheet.popResolve === resolve) { sheet.popResolve = null; resolve(); } }, 400);
    }
    else { sheet.pushed = false; resolve(); }
  });
}

window.addEventListener('popstate', () => {
  if (sheet.popResolve) { const r = sheet.popResolve; sheet.popResolve = null; r(); return; }
  if (sheet.open) closeSheet(true);
});

async function go(hash) {
  if (sheet.open) await closeSheet();
  if (location.hash === hash) route(); else location.hash = hash;
}

/* ---------------------------------------------------------------- screens */
const sectionHead = (title, link, linkText) => `
  <div class="flex items-baseline justify-between mb-2">
    <h2 class="text-h2">${title}</h2>
    ${link ? `<a href="${link}" class="text-sm font-semibold text-pen">${linkText}</a>` : ''}
  </div>`;

function billRow(b) {
  const who = b.customer?.name || 'Bina naam';
  const due = b.mode === 'Udhar' && !b.paid;
  return `<button type="button" data-act="view-bill" data-id="${b.id}" class="w-full text-left px-3 py-2.5 flex items-center justify-between gap-3 active:bg-paper">
    <span class="min-w-0">
      <span class="block font-medium truncate"><span class="font-mono text-mono-sm text-ink-2 mr-1.5">#${b.no}</span>${esc(who)}</span>
      <span class="block text-xs text-ink-2 tabular-nums">${timeStr(b.ts)} · ${MODE[b.mode] || b.mode} · ${pl(unitsOf(b.items), 'item')}</span>
    </span>
    <span class="shrink-0 text-right">
      <span class="block font-semibold tabular-nums ${due ? 'text-red' : ''}">${rs(b.total)}</span>
      ${due ? '<span class="block text-xs font-semibold text-red">baaki</span>' : ''}
    </span></button>`;
}

function viewHome() {
  const today = dayKey(Date.now()), yday = dayKey(Date.now() - 864e5);
  const bills = activeBills();
  const tBills = bills.filter((b) => dayKey(b.ts) === today);
  const sum = (arr, mode) => arr.filter((b) => !mode || b.mode === mode).reduce((s, b) => s + b.total, 0);
  const tTotal = sum(tBills), yTotal = sum(bills.filter((b) => dayKey(b.ts) === yday));
  let trend = '';
  if (yTotal > 0 && tBills.length) {
    const pct = Math.round(((tTotal - yTotal) / yTotal) * 100);
    trend = pct === 0 ? ' · kal jitna' : ` · <span class="${pct > 0 ? 'text-green' : 'text-red'}">kal se ${Math.abs(pct)}% ${pct > 0 ? 'zyada' : 'kam'}</span>`;
  }
  const low = state.products.filter((p) => stockStatus(p) !== 'ok').sort((a, b) => a.stock - b.stock);
  const recent = bills.slice().sort((a, b) => b.ts - a.ts).slice(0, 5);
  const cartN = state.cart.items.length;
  const split = [['UPI', sum(tBills, 'UPI')], ['Nakad', sum(tBills, 'Cash')], ['Udhar', sum(tBills, 'Udhar')]].filter(([, v]) => v > 0);

  const lowRows = low.slice(0, 5).map((p) => `
    <button type="button" data-act="restock" data-id="${p.id}" class="w-full text-left px-3 py-2.5 flex items-center justify-between gap-3 active:bg-paper">
      <span class="min-w-0">
        <span class="block font-medium truncate">${esc(p.name)}</span>
        <span class="block text-xs tabular-nums ${p.stock <= 0 ? 'text-red font-semibold' : 'text-amber font-semibold'}">${stockText(p)}</span>
      </span>
      <span class="shrink-0 text-sm font-semibold text-pen">Stock bharo</span></button>`).join('');

  return `
    ${planBanner()}
    <section aria-label="Aaj ki bikri" class="margin-rule pl-3.5">
      <p class="text-sm text-ink-2">Aaj ki bikri</p>
      <p class="text-amount-xl tabular-nums">${rs(tTotal)}</p>
      <p class="text-sm text-ink-2 tabular-nums">${tBills.length ? `${pl(tBills.length, 'bill')}${trend}` : 'Aaj abhi koi bill nahi bana'}</p>
      ${split.length ? `<p class="mt-1.5 text-sm tabular-nums flex flex-wrap gap-x-4">${split.map(([k, v]) => `<span><span class="text-ink-2">${k}</span> <span class="font-semibold ${k === 'Udhar' ? 'text-red' : ''}">${rs(v)}</span></span>`).join('')}</p>` : ''}
    </section>

    <section aria-label="Kaam" class="grid grid-cols-[1fr_auto] gap-2 -mt-2">
      <a href="#/invoice" class="btn-pen min-h-[54px] text-[17px]">${icon('receipt_long', 'text-[21px]')}${cartN ? `Bill jaari rakho · ${cartN}` : 'Naya bill'}</a>
      <a href="#/scan" class="btn-line min-h-[54px] px-5" aria-label="Barcode scan">${icon('barcode_scanner', 'text-[21px]')}Scan</a>
    </section>

    ${hisaabGrid()}

    <section aria-label="Kam stock">
      ${sectionHead(low.length ? `Maal kam hai <span class="text-ink-2 font-normal">(${low.length})</span>` : 'Stock', low.length > 5 ? '#/inventory?f=low' : '', 'Sab dekho')}
      ${low.length ? `<div class="block-card divide-y divide-line overflow-hidden">${lowRows}</div>`
        : `<p class="text-sm text-ink-2">${state.products.length ? 'Sab maal theek hai, kuch khatam nahi ho raha.' : 'Abhi maal ki list khaali hai. <a href="#/inventory" class="font-semibold text-pen">Item jodo</a>'}</p>`}
    </section>

    <section aria-label="Haal ke bill">
      ${sectionHead('Haal ke bill', bills.length ? '#/bills' : '', 'Sab bill')}
      ${recent.length ? `<div class="block-card divide-y divide-line overflow-hidden">${recent.map(billRow).join('')}</div>`
        : `<p class="text-sm text-ink-2">Pehla bill banao, wo yahan dikhega.</p>`}
    </section>`;
}

function emptyNote(title, text) {
  return `<div class="py-10 text-center"><p class="font-semibold">${title}</p><p class="text-sm text-ink-2 mt-0.5">${text}</p></div>`;
}

/* Inventory */
function chip(label, active, act, data) {
  return `<button type="button" data-act="${act}" data-v="${esc(data)}" aria-pressed="${active}" class="tab-link">${label}</button>`;
}

function viewInventory() {
  if (ui.query.f) { ui.invFilter = ui.query.f; ui.query.f = null; }
  return `
    <section aria-label="Maal dhoondho" class="flex flex-col gap-1">
      <form role="search" onsubmit="return false;" class="field flex items-center gap-2 pr-1">
        ${icon('search', 'text-[20px] text-ink-2')}
        <input id="inv-search" data-input="inv-search" type="search" value="${esc(ui.invQuery)}" aria-label="Maal dhoondho" placeholder="Naam ya barcode…" class="w-full bg-transparent border-none p-0 text-base focus:ring-0 placeholder:text-ink-2/60">
        <a href="#/scan?mode=stock" aria-label="Barcode scan" class="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-pen active:bg-line">${icon('barcode_scanner')}</a>
      </form>
      <div id="inv-chips" class="flex items-center gap-4 overflow-x-auto no-scrollbar -mx-page-margin px-page-margin border-b border-line"></div>
    </section>
    <section id="inv-summary" aria-label="Stock ka hisaab" class="flex items-center justify-between gap-2 -mt-2"></section>
    <section id="inv-list" aria-label="Maal" class="-mt-2"></section>`;
}

function renderInventoryParts() {
  const cats = [...new Set([...CATEGORIES.filter((c) => state.products.some((p) => p.category === c)), ...state.products.map((p) => p.category).filter(Boolean)])];
  const lowN = state.products.filter((p) => stockStatus(p) !== 'ok').length;
  $('#inv-chips').innerHTML = chip(`Sab <span class="tabular-nums">${state.products.length}</span>`, ui.invFilter === 'all', 'inv-filter', 'all')
    + chip(`Kam stock <span class="tabular-nums ${lowN ? 'text-red' : ''}">${lowN}</span>`, ui.invFilter === 'low', 'inv-filter', 'low')
    + cats.map((c) => chip(esc(c), ui.invFilter === 'cat:' + c, 'inv-filter', 'cat:' + c)).join('');

  const q = ui.invQuery.trim().toLowerCase();
  let list = state.products.filter((p) => {
    if (ui.invFilter === 'low' && stockStatus(p) === 'ok') return false;
    if (ui.invFilter.startsWith('cat:') && p.category !== ui.invFilter.slice(4)) return false;
    if (!q) return true;
    return p.name.toLowerCase().includes(q) || (p.category || '').toLowerCase().includes(q) || normCode(p.barcode).includes(q);
  });
  list.sort((a, b) => (ui.invFilter === 'low' ? a.stock - b.stock : a.name.localeCompare(b.name)));

  const value = state.products.reduce((s, p) => s + Math.max(0, p.stock) * p.price, 0);
  $('#inv-summary').innerHTML = `
    <p class="text-sm text-ink-2 tabular-nums">Kul maal <span class="font-semibold text-ink">${rs(value)}</span> ka</p>
    <div class="flex items-center gap-1">
      ${ui.invFilter === 'low' && lowN ? `<button type="button" data-act="order-list" class="btn-text px-2">${icon('send', 'text-[18px]')}Order list</button>` : ''}
      <button type="button" data-act="add-product" class="btn-text px-2">${icon('add', 'text-[20px]')}Naya item</button>
    </div>`;

  $('#inv-list').innerHTML = list.length ? `<div class="block-card divide-y divide-line overflow-hidden">${list.map(invCard).join('')}</div>`
    : state.products.length ? emptyNote('Kuch nahi mila', 'Naam thoda alag likh ke dekho.')
      : emptyNote('Maal ki list khaali hai', 'Upar "Naya item" dabao, ya barcode scan karke jodo.');
}

function invCard(p) {
  const st = stockStatus(p);
  const mrp = p.mrp && p.mrp !== p.price ? ` · <span class="line-through decoration-ink-2/50">MRP ${rs(p.mrp)}</span>` : '';
  const numCls = st === 'out' ? 'text-red' : st === 'low' ? 'text-amber' : 'text-ink';
  return `<article class="px-3 py-2.5 flex items-center justify-between gap-2">
    <button type="button" data-act="edit-product" data-id="${p.id}" class="text-left min-w-0 flex-1" aria-label="${esc(p.name)} badlo">
      <span class="block font-medium leading-snug">${esc(p.name)}</span>
      <span class="block text-xs text-ink-2 tabular-nums">${rs(p.price)}/${esc(p.unit)}${mrp}${st === 'out' ? ' · <span class="text-red font-semibold">khatam</span>' : st === 'low' ? ' · <span class="text-amber font-semibold">kam hai</span>' : ''}</span>
    </button>
    <div class="flex items-center shrink-0 rounded border border-line bg-paper">
      <button type="button" data-act="step-stock" data-id="${p.id}" data-d="-1" aria-label="Stock ek kam" class="w-9 h-9 flex items-center justify-center text-ink-2 active:bg-line">${icon('remove', 'text-[18px]')}</button>
      <button type="button" data-act="restock" data-id="${p.id}" aria-label="Stock likho" class="min-w-[38px] h-9 px-1 font-semibold tabular-nums ${numCls} border-x border-line" data-stock="${p.id}">${nf.format(p.stock)}</button>
      <button type="button" data-act="step-stock" data-id="${p.id}" data-d="1" aria-label="Stock ek zyada" class="w-9 h-9 flex items-center justify-center text-pen active:bg-line">${icon('add', 'text-[18px]')}</button>
    </div></article>`;
}

/* Invoice */
function viewInvoice() {
  return `
    <section aria-label="Bill me saamaan jodo" class="flex flex-col gap-2">
      <div class="relative">
        <form data-form="bill-search" role="search" class="field flex items-center gap-2 pr-1">
          ${icon('add', 'text-[20px] text-ink-2')}
          <input id="bill-search" data-input="bill-search" type="search" autocomplete="off" enterkeyhint="done" aria-label="Saamaan jodo" placeholder="Saamaan ka naam ya barcode…" class="w-full bg-transparent border-none p-0 text-base focus:ring-0 placeholder:text-ink-2/60">
          <a href="#/scan?mode=bill" aria-label="Scan karke jodo" class="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-pen active:bg-line">${icon('barcode_scanner')}</a>
        </form>
        <div id="suggest" class="absolute left-0 right-0 top-[52px] z-10 block-card overflow-hidden hidden divide-y divide-line shadow-[0_8px_24px_rgba(30,27,22,0.12)]"></div>
      </div>
      <div class="flex items-center justify-between gap-2" id="inv-meta"></div>
    </section>
    <section id="bill-items" aria-label="Bill ka saamaan" class="block-card -mt-3"></section>
    <section id="bill-pay" aria-label="Payment" class="flex flex-col gap-3 -mt-2"></section>`;
}

function renderInvoiceParts() {
  const c = state.cart;
  $('#inv-meta').innerHTML = `
    <button type="button" data-act="edit-customer" class="btn-text min-w-0">
      ${icon(c.customer ? 'person' : 'person_add', 'text-[19px]')}
      <span class="truncate">${c.customer ? esc(c.customer.name) : 'Grahak ka naam'}</span>
    </button>
    <span class="font-mono text-mono-sm text-ink-2">#${state.seq}</span>`;

  const lines = c.items.map((it) => {
    const p = it.pid ? product(it.pid) : null;
    const warn = p && it.qty > p.stock ? `<span class="block text-xs font-semibold text-amber tabular-nums">Stock me sirf ${nf.format(Math.max(0, p.stock))}</span>` : '';
    return `<div class="px-3 py-2.5 flex items-center justify-between gap-2">
      <div class="min-w-0">
        <span class="block font-medium leading-snug">${esc(it.name)}</span>
        <span class="block text-xs text-ink-2 tabular-nums">${rs(it.price)} × ${nf.format(it.qty)}</span>${warn}
      </div>
      <div class="flex items-center gap-2 shrink-0">
        <div class="flex items-center rounded border border-line bg-paper">
          <button type="button" data-act="cart-step" data-k="${it.key}" data-d="-1" aria-label="Ek kam" class="w-8 h-8 flex items-center justify-center ${it.qty <= 1 ? 'text-red' : 'text-ink-2'}">${icon(it.qty <= 1 ? 'delete' : 'remove', 'text-[17px]')}</button>
          <button type="button" data-act="cart-qty" data-k="${it.key}" class="min-w-[28px] h-8 font-semibold tabular-nums border-x border-line" aria-label="Kitne">${nf.format(it.qty)}</button>
          <button type="button" data-act="cart-step" data-k="${it.key}" data-d="1" aria-label="Ek aur" class="w-8 h-8 flex items-center justify-center text-pen">${icon('add', 'text-[17px]')}</button>
        </div>
        <span class="font-semibold min-w-[58px] text-right tabular-nums">${rs(it.price * it.qty)}</span>
      </div></div>`;
  }).join('');

  $('#bill-items').innerHTML = c.items.length ? `
    <div class="px-3 py-2 flex items-center justify-between text-xs text-ink-2 border-b border-line">
      <span>Saamaan</span>
      <button type="button" data-act="clear-cart" class="font-semibold text-red min-h-[28px]">Sab hatao</button>
    </div>
    <div class="divide-y divide-line">${lines}</div>` : `
    <div class="px-4 py-8 text-center">
      <p class="font-semibold">Bill khaali hai</p>
      <p class="text-sm text-ink-2 mt-0.5">Upar naam likho ya barcode scan karo.</p>
      <a href="#/scan?mode=bill" class="btn-line mt-3 min-h-[44px]">${icon('barcode_scanner', 'text-[20px]')}Scan karo</a></div>`;

  const t = cartTotals();
  const modeBtn = (m) => `<button type="button" data-act="set-mode" data-v="${m}" aria-pressed="${c.mode === m}" class="flex-1 min-h-[42px] rounded-sm text-base ${c.mode === m ? (m === 'Udhar' ? 'bg-red text-white font-semibold' : 'bg-ink text-paper font-semibold') : 'text-ink-2 font-medium'}">${MODE[m]}</button>`;
  const dis = !c.items.length ? 'disabled' : '';
  $('#bill-pay').innerHTML = `
    <div class="flex flex-col gap-1 px-1 tabular-nums">
      <div class="flex items-center justify-between text-sm text-ink-2"><span>Jod (${pl(t.units, 'item')})</span><span>${rs(t.subtotal)}</span></div>
      <div class="flex items-center justify-between text-sm">
        <button type="button" data-act="edit-discount" class="font-semibold text-pen min-h-[30px] disabled:text-ink-2/50" ${dis}>${t.discount ? 'Chhoot' : '+ Chhoot do'}</button>
        <span class="text-green">${t.discount ? '− ' + rs(t.discount) : ''}</span>
      </div>
      <div class="flex items-baseline justify-between pt-1.5 border-t border-dashed border-line-strong">
        <span class="text-h2">Kul</span><span class="text-amount-lg tabular-nums">${rs(t.total)}</span>
      </div>
    </div>
    <div class="flex gap-1 p-1 rounded bg-card border border-line" role="group" aria-label="Payment kaise">${['UPI', 'Cash', 'Udhar'].map(modeBtn).join('')}</div>
    ${c.mode === 'UPI' && c.items.length ? `<button type="button" data-act="show-qr" class="btn-text justify-center">${icon('qr_code_2', 'text-[20px]')}Grahak ko QR dikhao</button>` : ''}
    ${c.mode === 'Udhar' && !c.customer?.name ? `<p class="text-sm text-red -mt-1">Udhar ke liye grahak ka naam zaroori hai.</p>` : ''}
    <div class="grid grid-cols-[auto_1fr] gap-2">
      <button type="button" data-act="bill-save" ${dis} class="btn-line px-5">Save</button>
      <button type="button" data-act="bill-generate" ${dis} class="btn-pen">${icon('send', 'text-[20px]')}Bill banao aur bhejo</button>
    </div>`;
  renderHeader();
}

function renderSuggest() {
  const box = $('#suggest');
  if (!box) return;
  const q = ($('#bill-search').value || '').trim();
  if (!q) { box.classList.add('hidden'); box.innerHTML = ''; return; }
  const ql = q.toLowerCase();
  const hits = state.products.filter((p) => p.name.toLowerCase().includes(ql) || normCode(p.barcode).includes(ql)).slice(0, 6);
  box.innerHTML = hits.map((p) => `
    <button type="button" data-act="cart-add" data-id="${p.id}" class="w-full text-left px-3 py-2.5 min-h-[48px] flex items-center justify-between gap-2 active:bg-paper">
      <span class="min-w-0"><span class="block font-medium truncate">${esc(p.name)}</span>
      <span class="block text-xs tabular-nums ${p.stock <= 0 ? 'text-red font-semibold' : 'text-ink-2'}">${p.stock <= 0 ? 'Khatam' : nf.format(p.stock) + ' ' + esc(p.unit) + ' hai'}</span></span>
      <span class="font-semibold tabular-nums">${rs(p.price)}</span></button>`).join('')
    + `<button type="button" data-act="custom-item" data-v="${esc(q)}" class="w-full text-left px-3 py-2.5 min-h-[48px] flex items-center gap-2 text-pen active:bg-paper">${icon('edit_note', 'text-[20px]')}<span class="font-semibold truncate">“${esc(q)}” khula saamaan jodo</span></button>`;
  box.classList.remove('hidden');
}

function addToCart(p, qty = 1) {
  const c = state.cart;
  const ex = c.items.find((i) => i.pid === p.id);
  if (ex) ex.qty += qty;
  else c.items.push({ key: uid(), pid: p.id, name: p.name, price: p.price, cost: p.cost ?? null, qty });
  save();
}

/* Bills list */
function viewBills() {
  if (ui.query.f) { ui.billsFilter = ui.query.f; ui.query.f = null; }
  return `
    <section class="flex flex-col gap-1">
      <form role="search" onsubmit="return false;" class="field flex items-center gap-2">
        ${icon('search', 'text-[20px] text-ink-2')}
        <input data-input="bills-search" type="search" value="${esc(ui.billsQuery)}" aria-label="Bill dhoondho" placeholder="Bill number ya grahak ka naam…" class="w-full bg-transparent border-none p-0 text-base focus:ring-0 placeholder:text-ink-2/60">
      </form>
      <div id="bills-chips" class="flex items-center gap-4 overflow-x-auto no-scrollbar border-b border-line"></div>
    </section>
    <section id="bills-list" class="flex flex-col gap-5 -mt-1"></section>`;
}

function renderBillsParts() {
  const all = activeBills();
  const pending = all.filter((b) => b.mode === 'Udhar' && !b.paid);
  $('#bills-chips').innerHTML = chip('Sab', ui.billsFilter === 'all', 'bills-filter', 'all')
    + chip('Aaj', ui.billsFilter === 'today', 'bills-filter', 'today')
    + chip(`Udhar baaki <span class="tabular-nums ${pending.length ? 'text-red' : ''}">${pending.length}</span>`, ui.billsFilter === 'udhar', 'bills-filter', 'udhar');
  const q = ui.billsQuery.trim().toLowerCase();
  const today = dayKey(Date.now());
  const list = all.filter((b) => {
    if (ui.billsFilter === 'today' && dayKey(b.ts) !== today) return false;
    if (ui.billsFilter === 'udhar' && !(b.mode === 'Udhar' && !b.paid)) return false;
    if (!q) return true;
    return String(b.no).includes(q) || (b.customer?.name || 'bina naam').toLowerCase().includes(q);
  }).sort((a, b) => b.ts - a.ts);
  if (!list.length) { $('#bills-list').innerHTML = emptyNote('Koi bill nahi', ui.billsFilter === 'udhar' ? 'Kisi ka udhar baaki nahi hai.' : 'Bill banate hi yahan dikhenge.'); return; }
  const groups = [];
  list.forEach((b) => {
    const k = dayKey(b.ts);
    let g = groups[groups.length - 1];
    if (!g || g.k !== k) { g = { k, ts: b.ts, bills: [] }; groups.push(g); }
    g.bills.push(b);
  });
  $('#bills-list').innerHTML = groups.map((g) => `
    <div>
      <div class="flex items-baseline justify-between mb-1.5 px-0.5">
        <h2 class="text-h2">${dayLabel(g.ts)}</h2>
        <span class="text-sm text-ink-2 tabular-nums">${pl(g.bills.length, 'bill')} · <span class="font-semibold text-ink">${rs(g.bills.reduce((s, b) => s + b.total, 0))}</span></span>
      </div>
      <div class="block-card divide-y divide-line overflow-hidden">${g.bills.map(billRow).join('')}</div>
    </div>`).join('');
}

/* Settings */
function field(label, name, value, attrs = '') {
  return `<label class="flex flex-col gap-1">
    <span class="lbl">${label}</span>
    <input name="${name}" value="${esc(value)}" ${attrs} class="field">
  </label>`;
}

let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; if (ui.route === 'settings') route(); });

function viewSettings() {
  const s = state.shop;
  const raw = String(cloud.user?.user_metadata?.phone || cloud.user?.phone || '').replace(/\D/g, '').slice(-10);
  const phone = raw.length === 10 ? `+91 ${raw.slice(0, 5)} ${raw.slice(5)}` : '';
  return `
    <form data-form="settings" class="flex flex-col gap-3">
      <h2 class="text-h2">Dukaan</h2>
      ${field('Dukaan ka naam', 'name', s.name, 'required maxlength="60"')}
      ${field('Malik ka naam', 'ownerName', s.ownerName, 'maxlength="50"')}
      <div class="grid grid-cols-2 gap-3">
        ${field('Shehar', 'city', s.city, 'maxlength="40"')}
        ${field('Pincode', 'pincode', s.pincode, 'inputmode="numeric" maxlength="6" pattern="[0-9]{6}"')}
      </div>
      ${field('Area / mohalla', 'area', s.area, 'maxlength="60"')}
      ${field('Counter / chhoti line (bill pe)', 'counter', s.counter, 'maxlength="40"')}
      ${field('Phone (bill pe chhapega)', 'phone', s.phone, 'type="tel" inputmode="tel" maxlength="15"')}
      ${field('Pata', 'address', s.address, 'maxlength="120"')}
      ${field('UPI ID (QR isi pe banega)', 'upi', s.upi, 'placeholder="gupta@okaxis" autocapitalize="off" autocomplete="off"')}
      ${field('"Kam stock" kab dikhaye (kitne bache ho)', 'lowDefault', s.lowDefault, 'type="number" inputmode="numeric" min="0"')}
      <button type="submit" class="btn-pen">Save karo</button>
    </form>

    <section class="flex flex-col gap-3 pt-5 border-t border-line">
      <h2 class="text-h2">Plan</h2>
      <a href="#/plans" class="block-card px-3 min-h-[52px] flex items-center justify-between gap-3">
        <span><span class="block font-semibold">${PLANS[currentPlan()].name}</span><span class="block text-xs text-ink-2">${planLine()}</span></span>
        <span class="flex items-center text-sm font-semibold text-pen shrink-0">Plan dekho${icon('chevron_right', 'text-[20px]')}</span></a>
      <a href="#/reports" class="block-card px-3 min-h-[48px] flex items-center justify-between"><span class="font-medium">Dukaan ka poora hisaab</span>${icon('chevron_right', 'text-[20px] text-ink-2')}</a>
    </section>

    <section class="flex flex-col gap-3 pt-5 border-t border-line">
      <h2 class="text-h2">Account</h2>
      <div class="flex items-center justify-between gap-3">
        <div class="min-w-0">
          <p class="font-semibold tabular-nums">${esc(phone)}</p>
          <p class="text-xs text-ink-2">Doosre phone pe isi number se login karo, poora data wahan bhi aa jayega.</p>
        </div>
        <button type="button" data-act="logout" class="btn-text shrink-0">Logout</button>
      </div>
      <div class="block-card px-3 py-2.5 flex items-center justify-between gap-3">
        <div id="sync-line" class="flex flex-col">${syncLine()}</div>
        <button type="button" data-act="sync-now" class="btn-text shrink-0">${icon('sync', 'text-[19px]')}Abhi sync</button>
      </div>
    </section>

    <section class="flex flex-col gap-3 pt-5 border-t border-line">
      <h2 class="text-h2">Backup</h2>
      <p class="text-sm text-ink-2 -mt-2">Data apne aap cloud me jaata hai. Phir bhi chaho to ek file phone me rakh lo.</p>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" data-act="export" class="btn-line">${icon('download', 'text-[20px]')}File banao</button>
        <label class="btn-line cursor-pointer">${icon('upload', 'text-[20px]')}File se wapas
          <input type="file" accept="application/json,.json" data-input="import" class="sr-only"></label>
      </div>
      <a href="#/bills" class="block-card px-3 min-h-[48px] flex items-center justify-between"><span class="font-medium">Saare bill aur udhar</span>${icon('chevron_right', 'text-[20px] text-ink-2')}</a>
      ${installEvt ? `<button type="button" data-act="install" class="btn-pen">${icon('install_mobile', 'text-[20px]')}Phone pe app daalo</button>` : ''}
      <button type="button" data-act="wipe" class="btn-text justify-center text-red mt-2">Sab mitao, naye sire se shuru karo</button>
    </section>
    <p class="text-xs text-ink-2 text-center pb-2">KiranaKhata 2.0</p>`;
}

/* ---------------------------------------------------------------- scanner */
const scan = { stream: null, track: null, detector: null, zx: null, timer: 0, last: '', lastTs: 0, mode: 'bill', qty: 1, pid: null, code: '', torch: false, error: '', canvas: null };

function scanModesHtml() {
  const mb = (m, label) => `<button type="button" data-act="scan-mode" data-v="${m}" aria-pressed="${scan.mode === m}" class="flex-1 min-h-[40px] rounded-sm ${scan.mode === m ? 'bg-ink text-paper font-semibold' : 'text-ink-2 font-medium'}">${label}</button>`;
  return `<section aria-label="Scan kis liye" id="scan-modes" class="flex gap-1 p-1 rounded bg-card border border-line">${mb('bill', 'Bill me jodo')}${mb('stock', 'Stock bharo')}</section>`;
}

function viewScan() {
  if (ui.query.mode === 'stock' || ui.query.mode === 'bill') { scan.mode = ui.query.mode; ui.query.mode = null; }
  return `
    ${scanModesHtml()}

    <section aria-label="Camera" id="viewfinder" class="relative w-full h-[250px] rounded-lg bg-[#16140f] text-paper overflow-hidden -mt-2">
      <video id="cam" playsinline muted class="absolute inset-0 w-full h-full object-cover"></video>
      <div class="absolute inset-0 flex flex-col items-center justify-center gap-3 pointer-events-none">
        <div class="relative w-64 h-32 rounded-md border-2 border-white/70" id="reticle">
          <div class="laser absolute left-2 right-2 h-0.5 bg-[#E5483B] shadow-[0_0_8px_#E5483B]" style="top:50%"></div>
        </div>
        <p id="cam-msg" class="text-sm text-center px-3 py-0.5 rounded-full bg-black/40">Barcode ko laal line pe rakho</p>
      </div>
      <div id="cam-off" class="absolute inset-0 hidden flex-col items-center justify-center gap-3 p-6 text-center bg-[#16140f]">
        <span class="text-paper/70">${icon('no_photography', 'text-[34px]')}</span>
        <p id="cam-err" class="text-sm"></p>
        <button type="button" data-act="cam-start" class="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded bg-paper text-ink font-semibold">${icon('photo_camera', 'text-[20px]')}Camera chalu karo</button>
      </div>
    </section>

    <div class="grid grid-cols-[1fr_auto] gap-2 -mt-2">
      <form data-form="manual-code" class="field flex items-center gap-2 pr-1">
        <input name="code" type="text" inputmode="numeric" autocomplete="off" aria-label="Barcode number" placeholder="Barcode number likho" class="w-full bg-transparent border-none p-0 font-mono text-[14px] focus:ring-0 placeholder:font-sans placeholder:text-ink-2/60">
        <button type="submit" class="shrink-0 h-10 px-3 rounded-sm font-semibold text-pen active:bg-line">Dhoondho</button>
      </form>
      <label class="btn-line cursor-pointer px-3" aria-label="Photo khinch ke scan">
        ${icon('photo_camera', 'text-[21px]')}Photo
        <input type="file" accept="image/*" capture="environment" data-input="scan-photo" class="sr-only"></label>
    </div>

    <section id="scan-result" aria-live="polite"></section>`;
}

function renderScanResult() {
  const box = $('#scan-result');
  if (!box) return;
  const cartN = state.cart.items.length;
  const cartLink = scan.mode === 'bill' && cartN
    ? `<a href="#/invoice" class="btn-line justify-between px-3"><span class="tabular-nums">Bill dekho · ${pl(cartN, 'item')}</span><span class="tabular-nums font-bold">${rs(cartTotals().total)}</span></a>` : '';
  const auto = scan.mode === 'bill' ? `<label class="flex items-center gap-2.5 min-h-[40px] text-sm text-ink-2">
      <input type="checkbox" data-input="auto-add" ${state.autoAdd ? 'checked' : ''} class="w-5 h-5 rounded-sm border-line-strong text-pen focus:ring-pen"> Scan hote hi bill me jod do (bina poochhe)</label>` : '';

  const p = scan.pid ? product(scan.pid) : null;
  if (!scan.code) {
    box.innerHTML = `<div class="flex flex-col gap-3">${auto}
      <p class="text-sm text-ink-2">${scan.mode === 'bill' ? 'Jo saamaan scan karoge, wo bill me judta jayega.' : 'Naya maal aaya? Scan karo aur ginti badhao.'}</p>${cartLink}</div>`;
    return;
  }
  if (!p) {
    const lk = scan.lookup && scan.lookup.code === scan.code ? scan.lookup : null;
    const f = lk && lk.data;
    let info;
    if (lk && lk.loading) {
      info = `<p class="text-sm text-ink-2">Naam aur MRP dhoondh rahe hain…</p>`;
    } else if (f && f.source === 'catalog') {
      info = `<div class="rounded bg-green-soft px-3 py-2.5">
        <p class="text-xs font-semibold text-green">Doosri dukaanon ne ye pehle joda hai</p>
        <p class="font-semibold">${esc(f.name)}</p>
        <p class="text-sm tabular-nums">${f.mrp != null ? 'MRP ' + rs(f.mrp) : 'MRP pata nahi'}${f.unit ? ' · ' + esc(f.unit) : ''}</p></div>
        <p class="text-sm text-ink-2">Apna rate aur stock dekh ke save kar do.</p>`;
    } else if (f) {
      info = `<div class="rounded bg-paper border border-line px-3 py-2.5">
        <p class="text-xs font-semibold text-ink-2">Internet pe naam mila</p>
        <p class="font-semibold">${esc(f.name)}</p></div>
        <p class="text-sm text-ink-2">Rate daal ke save karo. Agli baar baaki dukaanon ko bhi ye naam mil jayega.</p>`;
    } else {
      info = `<p class="text-sm text-ink-2">Ye saamaan abhi list me nahi hai. Ek baar naam aur rate daal do, agli baar seedha bill me judega.</p>`;
    }
    box.innerHTML = `<div class="flex flex-col gap-3">${auto}<div class="block-card p-3 flex flex-col gap-3">
      <div><p class="text-xs font-semibold text-red">List me nahi hai</p>
        <p class="font-mono text-[15px]">${esc(scan.code)}</p></div>
      ${info}
      <button type="button" data-act="add-product" data-code="${esc(scan.code)}" ${lk && lk.loading ? 'disabled' : ''} class="btn-pen">${icon('add', 'text-[20px]')}List me jodo</button>
    </div>${cartLink}</div>`;
    return;
  }
  const st = stockStatus(p);
  const cta = scan.mode === 'bill' ? `Bill me jodo · ${rs(p.price * scan.qty)}` : `Stock me +${nf.format(scan.qty)} jodo`;
  box.innerHTML = `<div class="flex flex-col gap-3">${auto}
    <div class="block-card p-3 flex flex-col gap-3">
      <div class="flex items-start justify-between gap-2">
        <div class="min-w-0">
          <p class="font-semibold text-[17px] leading-snug">${esc(p.name)}</p>
          <p class="text-xs tabular-nums"><span class="${st === 'out' ? 'text-red font-semibold' : st === 'low' ? 'text-amber font-semibold' : 'text-ink-2'}">${stockText(p)}</span> <span class="font-mono text-ink-2">· ${esc(p.barcode || scan.code)}</span></p></div>
        <p class="text-amount-lg tabular-nums shrink-0">${rs(p.price)}</p>
      </div>
      <div class="flex items-center gap-2">
        <div class="flex items-center rounded border border-line bg-paper">
          <button type="button" data-act="scan-step" data-d="-1" aria-label="Ek kam" class="w-11 h-11 flex items-center justify-center text-ink-2">${icon('remove', 'text-[19px]')}</button>
          <span class="min-w-[32px] text-center font-semibold tabular-nums">${nf.format(scan.qty)}</span>
          <button type="button" data-act="scan-step" data-d="1" aria-label="Ek aur" class="w-11 h-11 flex items-center justify-center text-pen">${icon('add', 'text-[19px]')}</button>
        </div>
        <button type="button" data-act="scan-commit" class="btn-pen flex-1 tabular-nums">${cta}</button>
      </div>
    </div>${cartLink}</div>`;
}

function camMsg(text) { const m = $('#cam-msg'); if (m) m.textContent = text; }
function showCamOff(msg) {
  const off = $('#cam-off');
  if (!off) return;
  off.classList.remove('hidden'); off.classList.add('flex');
  $('#cam-err').textContent = msg;
}

async function startCamera() {
  stopCamera();
  const off = $('#cam-off');
  if (off) { off.classList.add('hidden'); off.classList.remove('flex'); }
  if (!navigator.mediaDevices?.getUserMedia) {
    showCamOff(location.protocol === 'https:' || location.hostname === 'localhost' ? 'Is browser me live camera nahi chalta. "Photo" dabao ya barcode number likho.' : 'Camera ke liye app ko https link se kholo. Abhi barcode number likh sakte ho.');
    return;
  }
  try {
    camMsg('Camera chalu ho raha hai…');
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
    } catch (e) {
      if (e && (e.name === 'NotAllowedError' || e.name === 'SecurityError')) throw e;
      stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
    }
    if (ui.route !== 'scan') { stream.getTracks().forEach((t) => t.stop()); return; }
    scan.stream = stream;
    scan.track = stream.getVideoTracks()[0];
    await tuneCamera(scan.track);
    const video = $('#cam');
    video.srcObject = stream;
    await video.play().catch(() => {});
    await setupDecoder();
    camMsg('Barcode ko laal line pe rakho, 15–20 cm door');
    scan.ticks = 0;
    loopScan();
  } catch (err) {
    const denied = err && (err.name === 'NotAllowedError' || err.name === 'SecurityError');
    showCamOff(denied ? 'Camera ki permission nahi mili. Chrome me upar 🔒 pe tap karke Camera "Allow" karo, ya "Photo" use karo.' : 'Camera nahi khul paya. "Photo" dabao ya barcode number likho.');
  }
}

// Phone cameras often start without continuous autofocus, which leaves close-up barcodes blurry.
async function tuneCamera(track) {
  const caps = track.getCapabilities ? track.getCapabilities() : {};
  const adv = {};
  if (Array.isArray(caps.focusMode) && caps.focusMode.includes('continuous')) adv.focusMode = 'continuous';
  if (caps.zoom && caps.zoom.max >= 1.5 && caps.zoom.min <= 1) adv.zoom = Math.min(caps.zoom.max, 1.5);
  if (Object.keys(adv).length) { try { await track.applyConstraints({ advanced: [adv] }); } catch { /* not supported */ } }
}

async function loadZXing() {
  if (scan.zx) return;
  if (!window.ZXing) {
    await new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = 'vendor/zxing.min.js'; s.onload = res; s.onerror = rej;
      document.head.appendChild(s);
    });
  }
  const Z = window.ZXing;
  const hints = new Map();
  hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.EAN_13, Z.BarcodeFormat.EAN_8, Z.BarcodeFormat.UPC_A, Z.BarcodeFormat.UPC_E, Z.BarcodeFormat.CODE_128, Z.BarcodeFormat.CODE_39, Z.BarcodeFormat.ITF, Z.BarcodeFormat.QR_CODE]);
  hints.set(Z.DecodeHintType.TRY_HARDER, true);
  scan.zx = new Z.MultiFormatReader();
  scan.zx.setHints(hints);
  scan.canvas = document.createElement('canvas');
}

// Uses the phone's built-in detector when it has one, and always loads ZXing as a second engine:
// on some Android phones the built-in detector exists but returns nothing.
async function setupDecoder() {
  const wanted = ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'itf', 'qr_code'];
  if (!scan.detector && 'BarcodeDetector' in window) {
    try {
      const formats = await window.BarcodeDetector.getSupportedFormats();
      const use = wanted.filter((f) => formats.includes(f));
      if (use.length) scan.detector = new window.BarcodeDetector({ formats: use });
    } catch { /* fall back to ZXing */ }
  }
  try { await loadZXing(); } catch { /* built-in detector only */ }
}

function zxCanvas(c) {
  const Z = window.ZXing;
  const src = new Z.HTMLCanvasElementLuminanceSource(c);
  for (const Bin of [Z.HybridBinarizer, Z.GlobalHistogramBinarizer]) {
    try { return scan.zx.decodeWithState(new Z.BinaryBitmap(new Bin(src))).getText(); }
    catch { /* try next */ } finally { scan.zx.reset(); }
  }
  return null;
}

// crop: 'band' = middle strip where the red line is, 'full' = whole frame.
function zxDecode(source, sw, sh, crop) {
  if (!sw || !sh) return null;
  const cw = crop === 'band' ? Math.round(sw * 0.9) : sw;
  const ch = crop === 'band' ? Math.round(sh * 0.45) : sh;
  const scale = Math.min(1, 1000 / cw);
  const c = scan.canvas;
  c.width = Math.round(cw * scale); c.height = Math.round(ch * scale);
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(source, (sw - cw) / 2, (sh - ch) / 2, cw, ch, 0, 0, c.width, c.height);
  return zxCanvas(c);
}

function loopScan() {
  clearTimeout(scan.timer);
  scan.timer = setTimeout(async () => {
    if (!scan.stream) return;
    const video = $('#cam');
    let code = null;
    if (video && video.readyState >= 2) {
      const t = (scan.ticks = (scan.ticks || 0) + 1);
      try {
        // Alternate engines and crops so a weak engine or bad crop never blocks scanning.
        if (scan.detector && (t % 3 !== 0 || !scan.zx)) {
          const r = await scan.detector.detect(video); code = r[0]?.rawValue || null;
        } else if (scan.zx) {
          code = zxDecode(video, video.videoWidth, video.videoHeight, t % 2 ? 'band' : 'full');
        }
      } catch { /* keep scanning */ }
    }
    if (code) onCode(code, true);
    loopScan();
  }, 160);
}

// Fallback that works on every phone: take a normal photo with the camera app and read it.
async function scanPhoto(file) {
  camMsg('Photo padh rahe hain…');
  try {
    await setupDecoder();
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
    const big = document.createElement('canvas');
    const s = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    big.width = Math.round(img.naturalWidth * s); big.height = Math.round(img.naturalHeight * s);
    big.getContext('2d').drawImage(img, 0, 0, big.width, big.height);
    URL.revokeObjectURL(img.src);
    let code = null;
    if (scan.detector) { try { code = (await scan.detector.detect(big))[0]?.rawValue || null; } catch { /* next */ } }
    if (!code && scan.zx) {
      code = zxDecode(big, big.width, big.height, 'full') || zxDecode(big, big.width, big.height, 'band');
      if (!code) { // barcode photographed sideways
        const r = document.createElement('canvas'); r.width = big.height; r.height = big.width;
        const rc = r.getContext('2d'); rc.translate(r.width, 0); rc.rotate(Math.PI / 2); rc.drawImage(big, 0, 0);
        code = zxDecode(r, r.width, r.height, 'full');
      }
    }
    if (code) onCode(code, false);
    else { beep(false); toast('Barcode padha nahi gaya. Barcode ko bada aur saaf rakh ke photo lo.', 3500); }
  } catch { toast('Photo nahi khul payi'); }
  camMsg(scan.stream ? 'Barcode ko laal line pe rakho, 15–20 cm door' : 'Barcode ko laal line pe rakho');
}

function stopCamera() {
  clearTimeout(scan.timer);
  if (scan.stream) scan.stream.getTracks().forEach((t) => t.stop());
  scan.stream = null; scan.track = null; scan.torch = false;
  const v = $('#cam'); if (v) v.srcObject = null;
}

let audioCtx;
function beep(ok = true) {
  try {
    audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = ok ? 1650 : 420; o.type = 'square';
    g.gain.setValueAtTime(0.08, audioCtx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.14);
    o.connect(g).connect(audioCtx.destination); o.start(); o.stop(audioCtx.currentTime + 0.15);
  } catch { /* sound is optional */ }
  if (navigator.vibrate) navigator.vibrate(ok ? 60 : [40, 60, 40]);
}

function onCode(raw, fromCamera) {
  const code = normCode(raw);
  if (!code) return;
  const now = Date.now();
  if (fromCamera && code === scan.last && now - scan.lastTs < 2500) return;
  scan.last = code; scan.lastTs = now;
  const p = findByBarcode(code);
  beep(!!p);
  const vf = $('#reticle'); if (vf) { vf.classList.remove('scan-hit'); void vf.offsetWidth; vf.classList.add('scan-hit'); }
  scan.code = code; scan.pid = p ? p.id : null; scan.qty = 1;
  if (!p) {
    scan.lookup = { code, loading: true, data: null };
    lookupBarcode(code).then((data) => {
      if (!scan.lookup || scan.lookup.code !== code) return;
      scan.lookup = { code, loading: false, data };
      if (ui.route === 'scan' && scan.code === code && !scan.pid) renderScanResult();
    });
  }
  if (p && scan.mode === 'bill' && state.autoAdd) {
    addToCart(p, 1);
    toast(`${p.name} jod diya · bill ${rs(cartTotals().total)}`);
    renderHeader(); renderNav();
  }
  renderScanResult();
}

async function toggleTorch() {
  if (!scan.track) { toast('Pehle camera chalu karo'); return; }
  const caps = scan.track.getCapabilities ? scan.track.getCapabilities() : {};
  if (!caps.torch) { toast('Is phone me torch ka control nahi milta'); return; }
  try {
    scan.torch = !scan.torch;
    await scan.track.applyConstraints({ advanced: [{ torch: scan.torch }] });
    renderHeader();
  } catch { scan.torch = false; toast('Torch nahi jali'); }
}

/* ---------------------------------------------------------------- sheets */
function productSheet(p, presetCode, prefill) {
  const isNew = !p;
  const pre = prefill || {};
  p = p || { name: pre.name || '', category: pre.category || '', mrp: pre.mrp ?? '', price: pre.mrp ?? '', stock: '', unit: pre.unit || 'pack', barcode: presetCode || '', low: null };
  const units = ['pack', 'pouch', 'kg', 'g', 'litre', 'piece', 'bottle', 'box', 'dozen'];
  const body = `
    <form data-form="product" data-id="${isNew ? '' : p.id}" class="flex flex-col gap-3">
      ${field('Naam', 'name', p.name, `required maxlength="80" placeholder="jaise Aashirvaad Atta 5kg" ${isNew ? 'autofocus' : ''}`)}
      <div class="grid grid-cols-2 gap-3">
        ${field('Bechne ka rate ₹', 'price', p.price, 'required type="number" inputmode="decimal" min="0" step="0.01"')}
        ${field('MRP ₹', 'mrp', p.mrp, 'type="number" inputmode="decimal" min="0" step="0.01"')}
      </div>
      ${field('Kharid rate ₹ (munafa dekhne ke liye, grahak ko nahi dikhega)', 'cost', p.cost ?? '', 'type="number" inputmode="decimal" min="0" step="0.01" placeholder="jis rate pe aap laaye"')}
      <div class="grid grid-cols-2 gap-3">
        ${field(isNew ? 'Abhi kitna hai' : 'Stock', 'stock', p.stock, 'type="number" inputmode="decimal" min="0" step="any" placeholder="0"')}
        <label class="flex flex-col gap-1">
          <span class="lbl">Kis hisaab se</span>
          <select name="unit" class="field">
            ${[...new Set([...units, p.unit])].map((u) => `<option ${u === p.unit ? 'selected' : ''}>${esc(u)}</option>`).join('')}
          </select>
        </label>
      </div>
      <label class="flex flex-col gap-1">
        <span class="lbl">Category</span>
        <input name="category" list="cat-list" value="${esc(p.category)}" maxlength="40" placeholder="Atta & Dal" class="field">
        <datalist id="cat-list">${[...new Set([...CATEGORIES, ...state.products.map((x) => x.category)])].filter(Boolean).map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
      </label>
      <div class="grid grid-cols-2 gap-3">
        ${field('Barcode', 'barcode', p.barcode, 'inputmode="numeric" autocomplete="off"')}
        ${field('"Kam" kab dikhaye', 'low', p.low ?? '', `type="number" inputmode="numeric" min="0" placeholder="${state.shop.lowDefault}"`)}
      </div>
      <button type="submit" class="btn-pen mt-1">${isNew ? 'List me jodo' : 'Save karo'}</button>
      ${isNew ? '' : `<button type="button" data-act="delete-product" data-id="${p.id}" class="btn-text justify-center text-red">Ye item hatao</button>`}
    </form>`;
  openSheet(isNew ? 'Naya item' : 'Item badlo', body);
}

function restockSheet(p) {
  const quick = [1, 5, 10, 12, 24, 50];
  openSheet('Stock bharo', `
    <div class="flex items-baseline justify-between gap-3 -mt-1">
      <p class="font-semibold min-w-0">${esc(p.name)}</p>
      <p class="text-sm shrink-0 tabular-nums ${p.stock <= 0 ? 'text-red font-semibold' : 'text-ink-2'}">Abhi ${nf.format(p.stock)} ${esc(p.unit)}</p>
    </div>
    <form data-form="restock" data-id="${p.id}" class="flex flex-col gap-3">
      ${field('Kitna naya maal aaya?', 'add', '', 'type="number" inputmode="decimal" step="any" placeholder="0" autofocus')}
      <div class="flex gap-2 flex-wrap -mt-1">${quick.map((q) => `<button type="button" data-act="restock-quick" data-v="${q}" class="px-3 min-h-[36px] rounded-sm border border-line bg-card font-semibold tabular-nums">+${q}</button>`).join('')}</div>
      ${field('Ya poora stock seedha likho', 'set', '', `type="number" inputmode="decimal" min="0" step="any" placeholder="${nf.format(p.stock)}"`)}
      <button type="submit" class="btn-pen">Stock save karo</button>
      <button type="button" data-act="order-one" data-id="${p.id}" class="btn-line">${icon('send', 'text-[19px]')}Supplier ko WhatsApp pe order</button>
    </form>`);
}

function customerSheet(after) {
  const c = state.cart.customer || { name: '', phone: '' };
  const known = [...new Map(state.bills.filter((b) => b.customer?.name).map((b) => [b.customer.name.toLowerCase(), b.customer])).values()].slice(0, 8);
  openSheet('Grahak', `
    <form data-form="customer" data-after="${after || ''}" class="flex flex-col gap-3">
      ${known.length ? `<div class="flex flex-wrap gap-2">${known.map((k) => `<button type="button" data-act="pick-customer" data-name="${esc(k.name)}" data-phone="${esc(k.phone || '')}" class="px-3 min-h-[36px] rounded-sm border border-line bg-card font-medium">${esc(k.name)}</button>`).join('')}</div>` : ''}
      ${field('Naam', 'name', c.name, 'maxlength="50" placeholder="jaise Sharma Ji" autofocus')}
      ${field('Mobile (WhatsApp pe bill bhejne ke liye)', 'phone', c.phone, 'type="tel" inputmode="tel" maxlength="13" placeholder="10 ank"')}
      <div class="grid grid-cols-[auto_1fr] gap-2">
        <button type="button" data-act="walkin" class="btn-line">Bina naam</button>
        <button type="submit" class="btn-pen">Save</button>
      </div>
    </form>`);
}

function upiLink(amount, note) {
  const s = state.shop;
  return `upi://pay?pa=${encodeURIComponent(s.upi)}&pn=${encodeURIComponent(s.name)}&am=${amount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(note)}`;
}
function qrSvg(text) {
  try {
    const q = window.qrcode(0, 'M'); q.addData(text); q.make();
    return q.createSvgTag({ cellSize: 5, margin: 2, scalable: true });
  } catch { return ''; }
}
function qrBlock(amount, note) {
  if (!state.shop.upi) {
    return `<a href="#/settings" data-act="go" data-to="#/settings" class="block-card p-3 flex items-center gap-3 text-sm">${icon('qr_code_2', 'text-[22px] text-ink-2')}<span>QR ke liye pehle settings me apna <b>UPI ID</b> daalo.</span></a>`;
  }
  return `<div class="block-card p-4 flex flex-col items-center gap-1">
    <div class="w-56 h-56 [&>svg]:w-full [&>svg]:h-full">${qrSvg(upiLink(amount, note))}</div>
    <p class="text-amount-lg tabular-nums">${rs(amount)}</p>
    <p class="font-mono text-mono-sm text-ink-2">${esc(state.shop.upi)}</p>
    <p class="text-sm text-ink-2 text-center mt-1">Grahak kisi bhi UPI app se scan karke de sakta hai</p></div>`;
}

function receiptText(b) {
  const s = state.shop;
  const lines = [
    `*${s.name}*`, s.address, s.phone ? `Ph: ${s.phone}` : '',
    `Bill #${b.no} • ${dateStr(b.ts)}, ${timeStr(b.ts)}`,
    b.customer?.name ? `Grahak: ${b.customer.name}` : '',
    '--------------------------',
    ...b.items.map((i) => `${i.name}\n   ${nf.format(i.qty)} x ${rs(i.price)} = ${rs(i.qty * i.price)}`),
    '--------------------------',
    b.discount ? `Jod: ${rs(b.subtotal)}\nChhoot: -${rs(b.discount)}` : '',
    `*Kul: ${rs(b.total)}* (${MODE[b.mode] || b.mode}${b.mode === 'Udhar' ? (b.paid ? ', chuka diya' : ', baaki') : ''})`,
    b.mode === 'UPI' && s.upi ? `UPI: ${s.upi}` : '',
    '',
    'Dhanyavaad! Phir padhariye 🙏',
  ];
  return lines.filter((l) => l !== '' && l != null).join('\n').replace('Dhanyavaad', '\nDhanyavaad');
}

function waUrl(text, phone) {
  let ph = String(phone || '').replace(/\D/g, '');
  if (ph.length === 10) ph = '91' + ph;
  return `https://wa.me/${ph.length >= 11 ? ph : ''}?text=${encodeURIComponent(text)}`;
}

function billSheet(b, justCreated) {
  const s = state.shop;
  const items = b.items.map((i) => `
    <div class="flex items-start justify-between gap-3 py-1">
      <div class="min-w-0"><p class="leading-snug">${esc(i.name)}</p>
      <p class="text-xs text-ink-2 tabular-nums">${nf.format(i.qty)} × ${rs(i.price)}</p></div>
      <span class="tabular-nums">${rs(i.price * i.qty)}</span></div>`).join('');
  const udharPending = b.mode === 'Udhar' && !b.paid;
  const status = udharPending ? `<span class="font-semibold text-red">Udhar baaki</span>`
    : b.mode === 'Udhar' ? `<span class="font-semibold text-green">Udhar chuka diya${b.paidMode ? ' · ' + (MODE[b.paidMode] || b.paidMode) : ''}</span>`
      : `<span class="font-semibold text-green">Mil gaya · ${MODE[b.mode] || b.mode}</span>`;
  openSheet(justCreated ? 'Bill ban gaya' : `Bill #${b.no}`, `
    ${justCreated ? `<p class="text-sm text-green font-semibold -mt-1">${icon('check_circle', 'text-[18px]', true)} Bill #${b.no} save ho gaya, stock bhi kam ho gaya.</p>` : ''}
    <article class="bg-card border border-line rounded-sm px-4 py-3 flex flex-col gap-1 shadow-[0_1px_0_#E2D8C3,0_3px_0_-1px_#FFFCF5,0_4px_0_-1px_#E2D8C3]">
      <header class="text-center pb-2 mb-1 border-b border-dashed border-line-strong">
        <p class="font-bold text-[17px]">${esc(s.name)}</p>
        ${s.address ? `<p class="text-xs text-ink-2">${esc(s.address)}</p>` : ''}
        <p class="font-mono text-mono-sm text-ink-2 mt-0.5">#${b.no} · ${dateStr(b.ts)} · ${timeStr(b.ts)}</p>
        <p class="text-sm">${esc(b.customer?.name || 'Bina naam')}${b.customer?.phone ? ' · ' + esc(b.customer.phone) : ''}</p>
      </header>
      ${items}
      <div class="pt-2 mt-1 border-t border-dashed border-line-strong flex flex-col gap-0.5 tabular-nums">
        ${b.discount ? `<div class="flex justify-between text-sm text-ink-2"><span>Jod</span><span>${rs(b.subtotal)}</span></div>
        <div class="flex justify-between text-sm text-ink-2"><span>Chhoot</span><span>− ${rs(b.discount)}</span></div>` : ''}
        <div class="flex items-baseline justify-between"><span class="text-h2">Kul</span><span class="text-amount-lg">${rs(b.total)}</span></div>
        <div class="flex items-center justify-between text-sm"><span class="text-ink-2">${pl(unitsOf(b.items), 'item')}</span>${status}</div>
      </div>
    </article>
    ${justCreated && b.mode === 'UPI' ? qrBlock(b.total, `Bill ${b.no}`) : ''}
    <a href="${waUrl(receiptText(b), b.customer?.phone)}" target="_blank" rel="noopener" class="btn bg-[#1F7A4D] text-white">${icon('chat', 'text-[20px]')}WhatsApp pe bhejo</a>
    <div class="grid grid-cols-2 gap-2 -mt-1">
      <button type="button" data-act="print-bill" data-id="${b.id}" class="btn-line">${icon('print', 'text-[19px]')}Print</button>
      <button type="button" data-act="share-bill" data-id="${b.id}" class="btn-line">${icon('ios_share', 'text-[19px]')}Aur jagah</button>
    </div>
    ${udharPending ? `<div class="flex flex-col gap-2 pt-3 border-t border-line">
      <p class="text-sm text-ink-2">Paisa mil gaya?</p>
      <div class="grid grid-cols-2 gap-2">
        <button type="button" data-act="mark-paid" data-id="${b.id}" data-v="Cash" class="btn bg-green text-white">Nakad mila</button>
        <button type="button" data-act="mark-paid" data-id="${b.id}" data-v="UPI" class="btn bg-green text-white">UPI se mila</button></div></div>` : ''}
    ${justCreated ? `<button type="button" data-act="sheet-close" class="btn-pen">Agla bill</button>`
      : `<button type="button" data-act="cancel-bill" data-id="${b.id}" class="btn-text justify-center text-red">Bill cancel karo (stock wapas judega)</button>`}`);
}

function printBill(b) {
  const s = state.shop;
  $('#print-area').innerHTML = `
    <div style="text-align:center"><strong style="font-size:15px">${esc(s.name)}</strong><br>${esc(s.address)}${s.phone ? '<br>Ph: ' + esc(s.phone) : ''}</div>
    <hr style="border:0;border-top:1px dashed #000">
    Bill #${b.no}<br>${dateStr(b.ts)} ${timeStr(b.ts)}<br>${esc(b.customer?.name || '')}
    <hr style="border:0;border-top:1px dashed #000">
    <table style="width:100%;border-collapse:collapse;font-size:12px">${b.items.map((i) => `<tr><td colspan="2">${esc(i.name)}</td></tr><tr><td>${nf.format(i.qty)} x ${rs(i.price)}</td><td style="text-align:right">${rs(i.qty * i.price)}</td></tr>`).join('')}</table>
    <hr style="border:0;border-top:1px dashed #000">
    ${b.discount ? `Jod: ${rs(b.subtotal)}<br>Chhoot: -${rs(b.discount)}<br>` : ''}
    <strong style="font-size:15px">KUL: ${rs(b.total)}</strong><br>${MODE[b.mode] || b.mode}
    <hr style="border:0;border-top:1px dashed #000">
    <div style="text-align:center">Dhanyavaad! Phir padhariye</div>`;
  window.print();
}

/* ----------------------------------------------------------- bill actions */
function finalizeBill() {
  const c = state.cart;
  if (!c.items.length) { toast('Bill me koi saamaan nahi hai'); return null; }
  if (c.mode === 'Udhar' && !c.customer?.name) { customerSheet('udhar'); toast('Udhar ke liye grahak ka naam daalo'); return null; }
  const t = cartTotals();
  const b = {
    id: uid(), no: state.seq, ts: Date.now(), customer: c.customer ? { ...c.customer } : null,
    items: c.items.map(({ pid, name, price, qty, cost }) => ({ pid, name, price, qty, cost: cost ?? product(pid)?.cost ?? null })),
    mode: c.mode, subtotal: t.subtotal, discount: t.discount, total: t.total, paid: c.mode !== 'Udhar',
  };
  b.items.forEach((i) => { const p = i.pid && product(i.pid); if (p) p.stock = Math.max(0, Math.round((p.stock - i.qty) * 1000) / 1000); });
  state.bills.unshift(b);
  state.seq += 1;
  state.cart = newCart();
  save();
  return b;
}

/* ---------------------------------------------------------- action table */
const actions = {
  'go': (el) => go(el.dataset.to),
  'sheet-close': () => closeSheet(),

  /* inventory */
  'inv-filter': (el) => { ui.invFilter = el.dataset.v; renderInventoryParts(); },
  'bills-filter': (el) => { ui.billsFilter = el.dataset.v; renderBillsParts(); },
  'add-product': async (el) => {
    const code = el.dataset.code || '';
    const lk = code && scan.lookup && scan.lookup.code === code ? scan.lookup.data : null;
    productSheet(null, code, lk);
  },
  'edit-product': (el) => { const p = product(el.dataset.id); if (p) productSheet(p); },
  'delete-product': async (el) => {
    const p = product(el.dataset.id);
    if (!p || !confirm(`"${p.name}" ko list se hatana hai?`)) return;
    state.products = state.products.filter((x) => x.id !== p.id);
    state.tombs = (state.tombs || []).concat(p.id);
    save(); await closeSheet(); toast('Item hata diya'); refresh();
  },
  'step-stock': (el) => {
    const p = product(el.dataset.id); if (!p) return;
    p.stock = Math.max(0, p.stock + Number(el.dataset.d));
    save();
    if (ui.route === 'inventory') {
      const card = el.closest('article');
      card.outerHTML = invCard(p);
      clearTimeout(actions._invT); actions._invT = setTimeout(renderInventoryParts, 1200);
    } else refresh();
  },
  'restock': (el) => { const p = product(el.dataset.id); if (p) restockSheet(p); },
  'restock-quick': (el) => { const i = el.closest('form').querySelector('[name=add]'); i.value = num(i.value) + Number(el.dataset.v); },
  'order-one': (el) => {
    const p = product(el.dataset.id); if (!p) return;
    window.open(waUrl(`Namaste, ${state.shop.name} ke liye order:\n• ${p.name} — ___ ${p.unit}\nDhanyavaad`), '_blank');
  },
  'order-list': () => {
    const low = state.products.filter((p) => stockStatus(p) !== 'ok').sort((a, b) => a.stock - b.stock);
    const text = `Namaste, ${state.shop.name} ke liye order list:\n${low.map((p) => `• ${p.name} (abhi ${nf.format(p.stock)} ${p.unit})`).join('\n')}\nDhanyavaad`;
    window.open(waUrl(text), '_blank');
  },

  /* invoice */
  'cart-add': (el) => {
    const p = product(el.dataset.id); if (!p) return;
    addToCart(p);
    const s = $('#bill-search'); if (s) { s.value = ''; renderSuggest(); }
    toast(`${p.name} jod diya`); renderInvoiceParts(); renderNav();
  },
  'custom-item': (el) => {
    openSheet('Khula saamaan', `<form data-form="custom-item" class="flex flex-col gap-3">
      ${field('Naam', 'name', el.dataset.v, 'required maxlength="60"')}
      <div class="grid grid-cols-2 gap-3">
        ${field('Rate ₹', 'price', '', 'required type="number" inputmode="decimal" min="0" step="0.01" autofocus')}
        ${field('Kitna', 'qty', '1', 'required type="number" inputmode="decimal" min="0.001" step="any"')}
      </div>
      <p class="text-sm text-ink-2">Ye sirf is bill me judega, maal ki list me nahi.</p>
      <button type="submit" class="btn-pen">Bill me jodo</button></form>`);
  },
  'cart-step': (el) => {
    const c = state.cart, it = c.items.find((i) => i.key === el.dataset.k); if (!it) return;
    it.qty = Math.round((it.qty + Number(el.dataset.d)) * 1000) / 1000;
    if (it.qty <= 0) c.items = c.items.filter((i) => i !== it);
    save(); renderInvoiceParts(); renderNav();
  },
  'cart-qty': (el) => {
    const it = state.cart.items.find((i) => i.key === el.dataset.k); if (!it) return;
    const v = prompt(`${it.name}: kitne?`, it.qty); if (v == null) return;
    const q = num(v, it.qty);
    if (q <= 0) state.cart.items = state.cart.items.filter((i) => i !== it); else it.qty = q;
    save(); renderInvoiceParts(); renderNav();
  },
  'clear-cart': () => { if (!confirm('Bill ka saara saamaan hatana hai?')) return; state.cart = newCart(); save(); renderInvoiceParts(); renderNav(); },
  'set-mode': (el) => {
    state.cart.mode = el.dataset.v; save(); renderInvoiceParts();
    if (el.dataset.v === 'Udhar' && !state.cart.customer?.name) customerSheet();
  },
  'edit-customer': () => customerSheet(),
  'pick-customer': (el) => { const f = el.closest('form'); f.name.value = el.dataset.name; f.phone.value = el.dataset.phone; },
  'walkin': async () => { state.cart.customer = null; save(); await closeSheet(); renderInvoiceParts(); },
  'edit-discount': () => {
    const t = cartTotals();
    const v = prompt(`Kitni chhoot ₹ (jod ${rs(t.subtotal)})`, t.discount || ''); if (v == null) return;
    state.cart.discount = Math.max(0, Math.min(num(v), t.subtotal)); save(); renderInvoiceParts();
  },
  'show-qr': () => { const t = cartTotals(); openSheet('UPI se payment', qrBlock(t.total, `Bill ${state.seq}`)); },
  'bill-save': () => { const b = finalizeBill(); if (b) { toast(`Bill #${b.no} save · ${rs(b.total)}`); refresh(); } },
  'bill-generate': () => { const b = finalizeBill(); if (b) { refresh(); billSheet(b, true); } },
  'view-bill': (el) => { const b = state.bills.find((x) => x.id === el.dataset.id); if (b) billSheet(b, false); },
  'print-bill': (el) => { const b = state.bills.find((x) => x.id === el.dataset.id); if (b) printBill(b); },
  'share-bill': async (el) => {
    const b = state.bills.find((x) => x.id === el.dataset.id); if (!b) return;
    const text = receiptText(b).replace(/\*/g, '');
    if (navigator.share) { try { await navigator.share({ title: `Bill #${b.no}`, text }); } catch { /* cancelled */ } }
    else if (navigator.clipboard) { await navigator.clipboard.writeText(text); toast('Bill copy ho gaya'); }
  },
  'mark-paid': async (el) => {
    const b = state.bills.find((x) => x.id === el.dataset.id); if (!b) return;
    b.paid = true; b.paidMode = el.dataset.v; b.paidTs = Date.now(); save();
    await closeSheet(); toast(`Bill #${b.no} ka udhar chuk gaya`); refresh();
  },
  'cancel-bill': async (el) => {
    const b = state.bills.find((x) => x.id === el.dataset.id); if (!b) return;
    if (!confirm(`Bill #${b.no} cancel karna hai? Saamaan ka stock wapas jud jayega.`)) return;
    b.items.forEach((i) => { const p = i.pid && product(i.pid); if (p) p.stock = Math.round((p.stock + i.qty) * 1000) / 1000; });
    b.cancelled = true; save(); await closeSheet(); toast(`Bill #${b.no} cancel ho gaya`); refresh();
  },

  /* scanner */
  'scan-mode': (el) => {
    scan.mode = el.dataset.v; scan.qty = 1;
    $('#scan-modes').outerHTML = scanModesHtml();
    renderScanResult();
  },
  'cam-start': () => startCamera(),
  'torch': () => toggleTorch(),
  'scan-step': (el) => { scan.qty = Math.max(1, scan.qty + Number(el.dataset.d)); renderScanResult(); },
  'scan-commit': () => {
    const p = product(scan.pid); if (!p) return;
    if (scan.mode === 'bill') {
      addToCart(p, scan.qty);
      toast(`${nf.format(scan.qty)} × ${p.name} bill me jod diya`);
    } else {
      p.stock = Math.round((p.stock + scan.qty) * 1000) / 1000; save();
      toast(`${p.name}: ab ${nf.format(p.stock)} ${p.unit}`);
    }
    scan.code = ''; scan.pid = null; scan.qty = 1; scan.last = '';
    renderScanResult(); renderHeader(); renderNav();
  },

  /* settings */
  'export': () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `kiranakhata-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('Backup file download ho gayi');
  },
  'install': async () => { if (!installEvt) return; installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; refresh(); },
  'wipe': async () => {
    if (!confirm('Saara maal, bill aur udhar is phone AUR cloud dono se mit jayega. Pehle backup file bana lo. Pakka mitana hai?')) return;
    if (!(await cloudWipe())) return;
    const keep = { shop: state.shop, seq: state.seq, storeId: state.storeId, synced: { p: {}, b: {}, c: {}, shop: state.synced?.shop }, cursor: {}, tombs: [] };
    state = Object.assign(freshState(false), keep); save(); toast('Sab saaf. Ab apna maal jodo.'); go('#/inventory');
  },
  'sync-now': () => { if (!navigator.onLine) { toast('Internet nahi hai'); return; } sync().then(() => toast(cloud.status === 'ok' ? 'Sync ho gaya' : 'Sync nahi ho paya')); },
  'logout': () => logout(),
  'login-change': () => { cloud.login.step = 'phone'; cloud.login.error = ''; rerenderLogin(); },
  'login-resend': () => sendOtp(cloud.login.phone, true),
  'login-mode': (el) => { cloud.login.mode = el.dataset.v; cloud.login.step = 'phone'; cloud.login.error = ''; cloud.login.reset = el.dataset.reset === '1'; rerenderLogin(); },
};

/* ------------------------------------------------------------ form submits */
const forms = {
  'product': async (fd, form) => {
    const id = form.dataset.id;
    const name = String(fd.get('name') || '').trim();
    const price = num(fd.get('price'), NaN);
    if (!name) return toast('Item ka naam daalo');
    if (!Number.isFinite(price) || price < 0) return toast('Bechne ka sahi rate daalo');
    const barcode = normCode(fd.get('barcode'));
    const dup = barcode && state.products.find((p) => p.id !== id && codesMatch(p.barcode, barcode));
    if (dup) return toast(`Ye barcode pehle se "${dup.name}" pe laga hai`);
    const lowRaw = String(fd.get('low') || '').trim(), costRaw = String(fd.get('cost') || '').trim();
    const data = {
      cost: costRaw === '' ? null : Math.max(0, num(costRaw)),
      name, price, barcode,
      category: String(fd.get('category') || '').trim(),
      mrp: num(fd.get('mrp'), 0) || price,
      stock: Math.max(0, num(fd.get('stock'), 0)),
      unit: String(fd.get('unit') || 'pack'),
      low: lowRaw === '' ? null : Math.max(0, num(lowRaw)),
    };
    let p;
    if (id) { p = product(id); Object.assign(p, data); state.cart.items.forEach((i) => { if (i.pid === id) { i.name = name; i.price = price; i.cost = data.cost; } }); }
    else { p = { id: uid(), ...data }; state.products.push(p); }
    save();
    await closeSheet();
    toast(id ? 'Save ho gaya' : `${name} list me jud gaya`);
    if (ui.route === 'scan' && barcode) { scan.code = barcode; scan.pid = p.id; scan.qty = 1; renderScanResult(); }
    else refresh();
  },
  'restock': async (fd, form) => {
    const p = product(form.dataset.id); if (!p) return;
    const add = num(fd.get('add'), 0), setRaw = String(fd.get('set') || '').trim();
    if (setRaw !== '') p.stock = Math.max(0, num(setRaw));
    else if (add) p.stock = Math.max(0, Math.round((p.stock + add) * 1000) / 1000);
    else return toast('Kitna aaya, wo likho');
    save(); await closeSheet(); toast(`${p.name}: ab ${nf.format(p.stock)} ${p.unit}`); refresh();
  },
  'customer': async (fd, form) => {
    const name = String(fd.get('name') || '').trim(), phone = String(fd.get('phone') || '').trim();
    state.cart.customer = name ? { name, phone } : null;
    save(); await closeSheet(); renderInvoiceParts();
    if (form.dataset.after === 'udhar' && name) toast('Ab "Bill banao" dabao');
  },
  'custom-item': async (fd) => {
    const name = String(fd.get('name') || '').trim(), price = num(fd.get('price'), NaN), qty = num(fd.get('qty'), 1);
    if (!name || !Number.isFinite(price) || qty <= 0) return toast('Naam, rate aur kitna, teeno daalo');
    state.cart.items.push({ key: uid(), pid: null, name, price, qty });
    save(); await closeSheet();
    const s = $('#bill-search'); if (s) s.value = '';
    renderSuggest(); renderInvoiceParts(); renderNav();
  },
  'bill-search': () => {
    const s = $('#bill-search'); const q = s.value.trim(); if (!q) return;
    const p = findByBarcode(q) || (() => { const hits = state.products.filter((x) => x.name.toLowerCase().includes(q.toLowerCase())); return hits.length === 1 ? hits[0] : null; })();
    if (p) { addToCart(p); s.value = ''; renderSuggest(); toast(`${p.name} jod diya`); renderInvoiceParts(); renderNav(); }
  },
  'login-pin': (fd, form) => {
    const L = cloud.login;
    const ph = form.dataset.action === 'signup' ? L.phone : String(fd.get('phone') || '').replace(/\D/g, '').slice(-10);
    const pin = String(fd.get('pin') || '');
    if (!/^[6-9]\d{9}$/.test(ph)) { L.error = 'Sahi 10 ank ka mobile number daalo'; rerenderLogin(); return; }
    if (!/^\d{4}$/.test(pin)) { L.error = '4 ank ka PIN daalo'; L.phone = ph; rerenderLogin(); return; }
    if (form.dataset.action === 'signup' && fd.get('pin2') !== pin) { L.error = 'Dono PIN alag hain. Dobara daalo.'; rerenderLogin(); return; }
    pinAuth(form.dataset.action, ph, pin);
  },
  'login-phone': (fd) => {
    const ph = String(fd.get('phone') || '').replace(/\D/g, '').slice(-10);
    if (!/^[6-9]\d{9}$/.test(ph)) { cloud.login.error = 'Sahi 10 ank ka mobile number daalo'; rerenderLogin(); return; }
    sendOtp(ph);
  },
  'login-otp': (fd) => {
    const t = String(fd.get('otp') || '').replace(/\D/g, '');
    if (t.length !== 6) { cloud.login.error = '6 ank ka OTP daalo'; rerenderLogin(); return; }
    verifyOtp(t);
  },
  'login-newpin': (fd) => {
    const pin = String(fd.get('pin') || '');
    if (!/^\d{4}$/.test(pin)) { cloud.login.error = '4 ank ka PIN daalo'; rerenderLogin(); return; }
    if (fd.get('pin2') !== pin) { cloud.login.error = 'Dono PIN alag hain. Dobara daalo.'; rerenderLogin(); return; }
    finishOtp(pin);
  },
  'manual-code': (fd, form) => { const c = normCode(fd.get('code')); if (!c) return; onCode(c, false); form.reset(); },
  'settings': (fd) => {
    const s = state.shop;
    s.name = String(fd.get('name') || '').trim() || s.name;
    s.counter = String(fd.get('counter') || '').trim();
    s.phone = String(fd.get('phone') || '').trim();
    s.address = String(fd.get('address') || '').trim();
    for (const k of ['ownerName', 'city', 'area', 'pincode']) s[k] = String(fd.get(k) || '').trim();
    s.upi = String(fd.get('upi') || '').trim();
    s.lowDefault = Math.max(0, num(fd.get('lowDefault'), 5));
    save(); toast('Save ho gaya'); renderHeader();
  },
};

const inputs = {
  'inv-search': (el) => { ui.invQuery = el.value; renderInventoryParts(); },
  'bills-search': (el) => { ui.billsQuery = el.value; renderBillsParts(); },
  'bill-search': () => renderSuggest(),
  'auto-add': (el) => { state.autoAdd = el.checked; save(); },
  'scan-photo': (el) => { const f = el.files && el.files[0]; if (f) scanPhoto(f); el.value = ''; },
  'import': (el) => {
    const f = el.files && el.files[0]; if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(r.result);
        if (!Array.isArray(data.products) || !Array.isArray(data.bills)) throw new Error('bad');
        if (!confirm(`Is file me ${data.products.length} item aur ${data.bills.length} bill hain. Abhi wala data hata ke ye lagana hai?`)) return;
        const base = freshState(false);
        const keep = { storeId: state.storeId, synced: { p: {}, b: {}, c: {}, shop: '' }, cursor: {}, tombs: [] };
        state = Object.assign(base, data, { shop: Object.assign(base.shop, data.shop || {}), cart: data.cart || newCart() }, keep);
        save();
        toast('Backup wapas aa gaya'); go('#/home');
      } catch { toast('Ye KiranaKhata ki backup file nahi hai'); }
    };
    r.readAsText(f);
    el.value = '';
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (el && !el.disabled && actions[el.dataset.act]) { e.preventDefault(); actions[el.dataset.act](el, e); return; }
  const box = $('#suggest');
  if (box && !e.target.closest('#suggest') && !e.target.closest('#bill-search')) box.classList.add('hidden');
});
document.addEventListener('submit', (e) => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  forms[f.dataset.form](new FormData(f), f);
});
document.addEventListener('input', (e) => { const n = e.target.dataset?.input; if (n && inputs[n] && e.target.type !== 'file' && e.target.type !== 'checkbox') inputs[n](e.target); });
document.addEventListener('change', (e) => { const n = e.target.dataset?.input; if (n && inputs[n] && (e.target.type === 'file' || e.target.type === 'checkbox')) inputs[n](e.target); });
document.addEventListener('focusin', (e) => { if (e.target.id === 'bill-search') renderSuggest(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sheet.open) closeSheet(); });

/* ----------------------------------------------------------------- router */
const views = { home: viewHome, inventory: viewInventory, invoice: viewInvoice, scan: viewScan, bills: viewBills, settings: viewSettings, login: viewLogin };

function route() {
  const raw = location.hash.replace(/^#\/?/, '');
  const [path, qs] = raw.split('?');
  let next = views[path] ? path : 'home';
  if (!loggedIn()) next = 'login';
  else if (cloud.blocked && next !== 'plans') next = 'blocked';
  else if (!cloud.blocked && next === 'blocked') next = 'home';
  else if (!state.shop.onboarded && next !== 'plans') next = 'setup';
  else if (next === 'login' || (next === 'setup' && state.shop.onboarded)) next = 'home';
  if (ui.route === 'scan' && next !== 'scan') stopCamera();
  ui.route = next;
  ui.query = Object.fromEntries(new URLSearchParams(qs || ''));
  refresh(true);
}

function refresh(scrollTop) {
  if (sheet.open && scrollTop) { sheet.open = false; sheet.pushed = false; $('#sheet-root').innerHTML = ''; }
  renderHeader(); renderNav();
  if (ui.route === 'scan' && !scrollTop && $('#cam')) { renderScanResult(); return; }
  $('#view').innerHTML = views[ui.route]();
  $('#view').className = `px-page-margin pt-5 flex flex-col ${['login', 'setup', 'blocked'].includes(ui.route) ? 'gap-6' : 'gap-section'}`;
  if (ui.route === 'inventory') renderInventoryParts();
  if (ui.route === 'invoice') renderInvoiceParts();
  if (ui.route === 'bills') renderBillsParts();
  if (ui.route === 'plans') loadPayHistory();
  if (ui.route === 'scan') { renderScanResult(); if (scrollTop) startCamera(); }
  if (scrollTop) window.scrollTo(0, 0);
}

document.addEventListener('visibilitychange', () => {
  if (ui.route !== 'scan') return;
  if (document.hidden) stopCamera(); else if ($('#cam')) startCamera();
});

window.addEventListener('hashchange', route);
// boot() runs at the end of business.js, once every screen is registered.
// Keep the clock in the invoice header fresh.
setInterval(() => { if (ui.route === 'invoice') renderHeader(); }, 30000);

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
