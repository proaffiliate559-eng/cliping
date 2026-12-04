/* KiranaKhata: offline kirana inventory, billing and barcode scanner.
 * Everything lives in localStorage on the phone; no server needed. */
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
const timeStr = (ts) => new Date(ts).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase();
const dateStr = (ts) => new Date(ts).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
const dayLabel = (ts) => {
  const k = dayKey(ts);
  if (k === dayKey(Date.now())) return 'Today';
  if (k === dayKey(Date.now() - 864e5)) return 'Yesterday';
  return new Date(ts).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
};
const pl = (n, word) => `${nf.format(n)} ${word}${n === 1 ? '' : /(ch|sh|x)$/.test(word) ? 'es' : /^(kg|g|litre|dozen)$/.test(word) ? '' : 's'}`;
const icon = (name, cls = 'text-title-lg', fill = false) =>
  `<span class="material-symbols-outlined ${cls}${fill ? ' icon-fill' : ''}" aria-hidden="true">${name}</span>`;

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
    shop: { name: 'Gupta Kirana Store', counter: 'Counter 1', phone: '', address: '', upi: '', lowDefault: 5 },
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
  state.shop = Object.assign(freshState(false).shop, state.shop || {});
}
function save(noSync) {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { toast('Phone storage full hai, data save nahi hua'); }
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

/* --------------------------------------------------------------- UI shell */
const ui = { route: 'home', query: {}, invFilter: 'all', invQuery: '', billsFilter: 'all', billsQuery: '' };

function toast(msg, ms = 2200) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), ms);
}

const badge = (text, kind = 'success') => {
  const cls = {
    success: 'bg-success-container text-on-success-container',
    warning: 'bg-warning-container text-on-warning-container',
    error: 'bg-light-error-container text-light-on-error-container',
    neutral: 'bg-light-secondary-container text-light-on-secondary-container',
  }[kind];
  return `<span role="status" class="shrink-0 inline-flex items-center px-2.5 py-1 rounded-full ${cls}"><span class="font-label text-label-sm tabular-nums">${text}</span></span>`;
};

function renderHeader() {
  const cartN = state.cart.items.length;
  const map = {
    home: [`${esc(state.shop.counter || 'Counter 1')} • Open`, syncBadge()],
    inventory: ['Stock &amp; Rates', badge(`${state.products.length} SKUs`)],
    invoice: [`Bill #${state.seq} • ${timeStr(Date.now())}`, badge(`${cartN} item${cartN === 1 ? '' : 's'}`, 'neutral')],
    scan: ['Barcode Scanner', `<button data-act="torch" type="button" aria-label="Toggle flashlight" class="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-low text-light-on-surface hover:bg-light-surface-container-high">${icon(scan.torch ? 'flashlight_off' : 'flashlight_on')}</button>`],
    bills: ['Bills &amp; Udhar', badge(pl(activeBills().length, 'bill'), 'neutral')],
    settings: ['Shop Settings', syncBadge()],
    login: ['', ''],
  };
  const [sub, right] = map[ui.route] || map.home;
  $('#topbar').innerHTML = `
    <button type="button" data-act="go" data-to="#/settings" class="flex items-center gap-gutter-md text-left min-w-0" aria-label="Shop settings">
      <div class="w-10 h-10 shrink-0 rounded bg-light-primary text-light-on-primary flex items-center justify-center">${icon('storefront', 'text-title-lg', true)}</div>
      <div class="min-w-0">
        <h1 class="font-title text-title-md text-light-on-surface truncate">${esc(state.shop.name || 'My Kirana Store')}</h1>
        <p class="font-body text-body-sm text-light-on-surface-variant truncate">${sub}</p>
      </div>
    </button>${right}`;
}

function renderNav() {
  const hide = ui.route === 'login';
  $('#bottomnav').classList.toggle('hidden', hide);
  $('#topbar').classList.toggle('hidden', hide);
  const tabs = [['home', 'home', 'Home'], ['inventory', 'inventory_2', 'Inventory'], ['invoice', 'receipt_long', 'Invoice'], ['scan', 'qr_code_scanner', 'Scan']];
  const cartN = state.cart.items.length;
  $('#bottomnav').innerHTML = tabs.map(([r, ic, label]) => {
    const on = ui.route === r || (r === 'home' && (ui.route === 'bills' || ui.route === 'settings'));
    const dot = r === 'invoice' && cartN && ui.route !== 'invoice'
      ? `<span class="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-light-primary text-light-on-primary font-label text-[10px] leading-4 text-center tabular-nums">${cartN}</span>` : '';
    return `<a href="#/${r}" ${on ? 'aria-current="page"' : ''} class="flex flex-col items-center justify-center gap-1 py-1.5 min-h-[48px] rounded ${on ? 'bg-light-primary-container/15 text-light-primary' : 'text-light-on-surface-variant hover:bg-light-surface-container-low'}">
      <span class="relative">${icon(ic, 'text-title-lg', on)}${dot}</span>
      <span class="font-label text-label-sm">${label}</span></a>`;
  }).join('');
}

/* ----------------------------------------------------------- bottom sheet */
const sheet = { open: false, pushed: false, popResolve: null };

function openSheet(title, body, onMount) {
  const root = $('#sheet-root');
  const replacing = sheet.open;
  root.innerHTML = `
    <div class="sheet-backdrop fixed inset-0 z-40 bg-black/40 ${replacing ? 'open' : ''}" data-act="sheet-close"></div>
    <div class="sheet-panel ${replacing ? 'open' : ''} fixed bottom-0 left-0 right-0 z-50 max-w-[430px] mx-auto bg-light-surface rounded-t-xl max-h-[92vh] overflow-y-auto shadow-sm" role="dialog" aria-modal="true" aria-label="${esc(title)}">
      <div class="sticky top-0 z-10 bg-light-surface px-page-margin pt-gutter-sm pb-gutter-sm flex flex-col gap-gutter-sm">
        <div class="mx-auto w-10 h-1 rounded-full bg-light-outline-variant"></div>
        <div class="flex items-center justify-between gap-gutter-sm">
          <h2 class="font-headline text-headline-md text-light-on-surface">${esc(title)}</h2>
          <button type="button" data-act="sheet-close" aria-label="Close" class="w-10 h-10 rounded-full flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container">${icon('close')}</button>
        </div>
      </div>
      <div class="px-page-margin pt-gutter-sm flex flex-col gap-gutter-lg" style="padding-bottom:max(24px, env(safe-area-inset-bottom))">${body}</div>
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
function statTile(label, value) {
  return `<div class="rounded bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-xs min-w-0">
    <span class="font-label text-label-sm text-light-on-surface-variant">${label}</span>
    <span class="font-title text-title-md text-light-on-surface tabular-nums truncate">${value}</span></div>`;
}

function billRow(b) {
  const who = b.customer?.name || 'Walk-in';
  const tag = b.mode === 'Udhar' && !b.paid ? ` ${badge('Udhar baaki', 'warning')}` : '';
  return `<button type="button" data-act="view-bill" data-id="${b.id}" class="w-full text-left rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm hover:bg-light-surface-container-low transition-colors duration-state-change ease-state-change flex items-center justify-between gap-gutter-md">
    <div class="min-w-0">
      <h3 class="font-title text-title-md text-light-on-surface truncate">Bill #${b.no} — ${esc(who)}</h3>
      <p class="font-body text-body-sm text-light-on-surface-variant tabular-nums">${pl(unitsOf(b.items), 'item')} • ${b.mode} • ${timeStr(b.ts)}</p>
      ${tag ? `<div class="mt-1">${tag}</div>` : ''}
    </div>
    <span class="font-title text-title-md text-light-on-surface tabular-nums shrink-0">${rs(b.total)}</span></button>`;
}

function viewHome() {
  const today = dayKey(Date.now()), yday = dayKey(Date.now() - 864e5);
  const bills = activeBills();
  const tBills = bills.filter((b) => dayKey(b.ts) === today);
  const sum = (arr, mode) => arr.filter((b) => !mode || b.mode === mode).reduce((s, b) => s + b.total, 0);
  const tTotal = sum(tBills), yTotal = sum(bills.filter((b) => dayKey(b.ts) === yday));
  let trend = '<span class="font-body text-body-sm text-light-on-surface-variant">Kal ka data nahi</span>';
  if (yTotal > 0) {
    const pct = Math.round(((tTotal - yTotal) / yTotal) * 100);
    trend = `<span class="font-body text-body-sm ${pct >= 0 ? 'text-light-secondary' : 'text-light-error'} tabular-nums">${pct >= 0 ? '+' : ''}${pct}% vs yesterday</span>`;
  }
  const udharToday = sum(tBills, 'Udhar');
  const pending = bills.filter((b) => b.mode === 'Udhar' && !b.paid);
  const pendingAmt = pending.reduce((s, b) => s + b.total, 0);
  const low = state.products.filter((p) => stockStatus(p) !== 'ok').sort((a, b) => a.stock - b.stock);
  const recent = bills.slice().sort((a, b) => b.ts - a.ts).slice(0, 5);
  const cartN = state.cart.items.length;

  const lowCards = low.map((p) => {
    const out = p.stock <= 0;
    return `<article class="min-w-[210px] max-w-[230px] rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col justify-between gap-gutter-md">
      <header class="flex flex-col gap-gutter-xs">
        <span class="font-label text-label-sm ${out ? 'text-light-error' : 'text-warning'} tabular-nums">${out ? '0 left' : esc(pl(p.stock, p.unit)) + ' left'}</span>
        <h3 class="font-title text-title-md text-light-on-surface line-clamp-2">${esc(p.name)}</h3>
        <p class="font-body text-body-sm text-light-on-surface-variant tabular-nums">${rs(p.price)} / ${esc(p.unit)}</p>
      </header>
      <button type="button" data-act="restock" data-id="${p.id}" class="inline-flex items-center justify-center w-full min-h-[40px] py-2 px-3 rounded ${out ? 'bg-light-error-container text-light-on-error-container' : 'bg-light-surface-variant text-light-on-surface-variant'} hover:opacity-90">
        <span class="font-label text-label-md">${out ? 'Order Now' : '+ Restock'}</span></button>
    </article>`;
  }).join('');

  return `
    <section aria-label="Quick actions" class="grid grid-cols-2 gap-gutter-md">
      <a href="#/scan" class="rounded-md bg-light-primary text-light-on-primary p-gutter-lg shadow-sm hover:bg-light-primary-container active:scale-[0.98] transition-transform duration-state-change ease-state-change flex flex-col justify-between gap-gutter-md min-h-[108px]">
        ${icon('qr_code_scanner', 'text-headline-lg-mobile')}
        <div><h2 class="font-title text-title-md">Scan Item</h2><p class="font-body text-body-sm">Bill or restock</p></div>
      </a>
      <a href="#/invoice" class="rounded-md bg-light-secondary text-light-on-secondary p-gutter-lg shadow-sm hover:opacity-95 active:scale-[0.98] transition-transform duration-state-change ease-state-change flex flex-col justify-between gap-gutter-md min-h-[108px]">
        ${icon('receipt_long', 'text-headline-lg-mobile')}
        <div><h2 class="font-title text-title-md">${cartN ? 'Continue Bill' : 'New Invoice'}</h2><p class="font-body text-body-sm">${cartN ? `${cartN} item${cartN === 1 ? '' : 's'} in bill` : 'Create fast bill'}</p></div>
      </a>
    </section>

    <section aria-label="Today's sales">
      <article class="w-full rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
        <header class="flex items-center justify-between">
          <h2 class="font-title text-title-md text-light-on-surface">Today's Sales</h2>
          <span class="font-label text-label-sm px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container tabular-nums">${tBills.length} Bill${tBills.length === 1 ? '' : 's'}</span>
        </header>
        <div class="flex items-center justify-between gap-gutter-sm flex-wrap">
          <p class="font-display text-display-lg-mobile text-light-on-surface tabular-nums">${rs(tTotal)}</p>
          ${trend}
        </div>
        <div class="grid ${udharToday ? 'grid-cols-3' : 'grid-cols-2'} gap-gutter-md pt-gutter-md border-t border-light-outline-variant/40">
          ${statTile('UPI Received', rs(sum(tBills, 'UPI')))}
          ${statTile('Cash Counter', rs(sum(tBills, 'Cash')))}
          ${udharToday ? statTile('Udhar', rs(udharToday)) : ''}
        </div>
      </article>
    </section>

    ${pending.length ? `
    <a href="#/bills?f=udhar" class="rounded-md bg-warning-container text-on-warning-container px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md shadow-sm">
      <div class="flex items-center gap-gutter-md">${icon('account_balance_wallet')}
        <div><p class="font-label text-label-lg">Udhar baaki: <span class="tabular-nums">${rs(pendingAmt)}</span></p>
        <p class="font-body text-body-sm tabular-nums">${pl(pending.length, 'bill')} pending</p></div></div>
      ${icon('chevron_right')}
    </a>` : ''}

    <section aria-label="Low stock alerts" class="flex flex-col gap-gutter-md">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-gutter-sm">
          <h2 class="font-headline text-headline-md text-light-on-surface">Low Stock</h2>
          ${low.length ? badge(`${low.length} item${low.length === 1 ? '' : 's'}`, 'warning') : badge('All good')}
        </div>
        <a href="#/inventory?f=low" class="font-label text-label-md text-light-primary hover:underline">View all</a>
      </div>
      ${low.length ? `<div class="flex gap-gutter-md overflow-x-auto no-scrollbar pb-1 -mx-page-margin px-page-margin">${lowCards}</div>`
        : `<p class="font-body text-body-md text-light-on-surface-variant">Sab items stock me hain.</p>`}
    </section>

    <section aria-label="Recent bills" class="flex flex-col gap-gutter-md">
      <div class="flex items-center justify-between">
        <h2 class="font-headline text-headline-md text-light-on-surface">Recent Bills</h2>
        <a href="#/bills" class="font-label text-label-md text-light-primary hover:underline">All Bills</a>
      </div>
      <div class="flex flex-col gap-gutter-sm">
        ${recent.length ? recent.map(billRow).join('') : emptyBox('receipt_long', 'Abhi koi bill nahi', 'Pehla bill banane ke liye New Invoice dabao.')}
      </div>
    </section>`;
}

function emptyBox(ic, title, text) {
  return `<div class="rounded-md bg-light-surface-container-low p-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
    <span class="text-light-on-surface-variant">${icon(ic, 'text-headline-lg')}</span>
    <p class="font-title text-title-md text-light-on-surface">${title}</p>
    <p class="font-body text-body-sm text-light-on-surface-variant">${text}</p></div>`;
}

/* Inventory */
function chip(label, active, act, data) {
  return `<button type="button" data-act="${act}" data-v="${esc(data)}" aria-pressed="${active}" class="shrink-0 inline-flex items-center px-4 py-2 min-h-[36px] rounded-full ${active ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container text-light-on-surface-variant hover:bg-light-surface-container-high'} transition-colors duration-state-change ease-state-change">
    <span class="font-label text-label-md">${label}</span></button>`;
}

function viewInventory() {
  if (ui.query.f) { ui.invFilter = ui.query.f; ui.query.f = null; }
  return `
    <section aria-label="Search inventory" class="flex flex-col gap-gutter-md">
      <form role="search" onsubmit="return false;" class="w-full flex items-center gap-gutter-sm px-gutter-lg min-h-[48px] rounded-md bg-light-surface-container-lowest shadow-sm border border-light-outline-variant/50 focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">
        ${icon('search', 'text-title-lg text-light-on-surface-variant')}
        <input id="inv-search" data-input="inv-search" type="search" value="${esc(ui.invQuery)}" aria-label="Search kirana items" placeholder="Search atta, dal, oil, or barcode..." class="w-full bg-transparent border-none p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:ring-0">
        <a href="#/scan?mode=stock" aria-label="Scan barcode" class="inline-flex items-center justify-center w-10 h-10 rounded-full text-light-primary hover:bg-light-surface-container-low">${icon('qr_code_scanner')}</a>
      </form>
      <div id="inv-chips" class="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar pb-1 -mx-page-margin px-page-margin"></div>
    </section>
    <section id="inv-summary" aria-label="Stock summary" class="rounded-md bg-light-surface-container-low px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-sm"></section>
    <section id="inv-list" aria-label="Inventory items" class="flex flex-col gap-gutter-md"></section>`;
}

function renderInventoryParts() {
  const cats = [...new Set([...CATEGORIES.filter((c) => state.products.some((p) => p.category === c)), ...state.products.map((p) => p.category).filter(Boolean)])];
  const lowN = state.products.filter((p) => stockStatus(p) !== 'ok').length;
  $('#inv-chips').innerHTML = chip(`All (${state.products.length})`, ui.invFilter === 'all', 'inv-filter', 'all')
    + chip(`Low Stock (${lowN})`, ui.invFilter === 'low', 'inv-filter', 'low')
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
    <div><span class="font-label text-label-sm text-light-on-surface-variant">Total Stock Value</span>
      <p class="font-title text-title-lg text-light-on-surface tabular-nums">${rs(value)}</p></div>
    <div class="flex items-center gap-gutter-sm">
      ${ui.invFilter === 'low' && lowN ? `<button type="button" data-act="order-list" class="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded bg-light-surface-container-lowest text-light-on-surface shadow-sm hover:opacity-90">${icon('share', 'text-title-md')}<span class="font-label text-label-md">Order List</span></button>` : ''}
      <button type="button" data-act="add-product" class="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded bg-light-secondary-container text-light-on-secondary-container hover:opacity-90">${icon('add', 'text-title-md')}<span class="font-label text-label-md">Add Item</span></button>
    </div>`;

  $('#inv-list').innerHTML = list.length ? list.map(invCard).join('')
    : state.products.length ? emptyBox('search_off', 'Koi item nahi mila', 'Search ya filter badal ke dekho.')
      : emptyBox('inventory_2', 'Inventory khaali hai', 'Add Item dabao ya barcode scan karke item jodo.');
}

function invCard(p) {
  const st = stockStatus(p);
  const b = st === 'out' ? badge('Out of Stock', 'error') : st === 'low' ? badge('Low Stock', 'warning') : badge('In Stock');
  const mrp = p.mrp && p.mrp !== p.price ? `MRP ${rs(p.mrp)} • ` : '';
  return `<article class="w-full rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
    <header class="flex items-start justify-between gap-gutter-sm">
      <button type="button" data-act="edit-product" data-id="${p.id}" class="text-left min-w-0 flex-1" aria-label="Edit ${esc(p.name)}">
        <h2 class="font-title text-title-md text-light-on-surface">${esc(p.name)}</h2>
        <p class="font-body text-body-sm text-light-on-surface-variant tabular-nums">${esc(p.category || 'General')} • ${mrp}Sell ${rs(p.price)}/${esc(p.unit)}</p>
      </button>
      ${b}
    </header>
    <footer class="flex items-center justify-between gap-gutter-sm pt-2 border-t border-light-outline-variant/40">
      <span class="font-mono text-mono-sm text-light-on-surface-variant truncate">${esc(p.barcode) || '<span class="font-body text-body-sm">No barcode</span>'}</span>
      <div class="flex items-center gap-gutter-sm shrink-0">
        <button type="button" data-act="step-stock" data-id="${p.id}" data-d="-1" aria-label="Decrease stock" class="w-10 h-10 rounded-full bg-light-surface-container-low text-light-on-surface flex items-center justify-center hover:bg-light-surface-container-high">${icon('remove', 'text-title-md')}</button>
        <button type="button" data-act="restock" data-id="${p.id}" aria-label="Set stock" class="font-title text-title-md text-light-on-surface min-w-[36px] text-center tabular-nums" data-stock="${p.id}">${nf.format(p.stock)}</button>
        <button type="button" data-act="step-stock" data-id="${p.id}" data-d="1" aria-label="Increase stock" class="w-10 h-10 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center hover:bg-light-primary-container">${icon('add', 'text-title-md')}</button>
      </div>
    </footer></article>`;
}

/* Invoice */
function viewInvoice() {
  return `
    <section aria-label="Add items to invoice" class="flex flex-col gap-gutter-md">
      <div class="relative">
        <form data-form="bill-search" role="search" class="w-full flex items-center gap-gutter-sm px-gutter-lg min-h-[48px] rounded-md bg-light-surface-container-lowest shadow-sm border border-light-outline-variant/50 focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">
          ${icon('add_shopping_cart', 'text-title-lg text-light-on-surface-variant')}
          <input id="bill-search" data-input="bill-search" type="search" autocomplete="off" enterkeyhint="done" aria-label="Add item to bill" placeholder="Add item by name or barcode..." class="w-full bg-transparent border-none p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:ring-0">
          <a href="#/scan?mode=bill" aria-label="Scan barcode to add" class="inline-flex items-center justify-center w-10 h-10 rounded-full text-light-primary hover:bg-light-surface-container-low">${icon('qr_code_scanner')}</a>
        </form>
        <div id="suggest" class="absolute left-0 right-0 top-[52px] z-10 rounded-md bg-light-surface-container-lowest shadow-sm border border-light-outline-variant/50 overflow-hidden hidden"></div>
      </div>
      <div class="flex items-center justify-between gap-gutter-sm" id="inv-meta"></div>
    </section>
    <section id="bill-items" aria-label="Bill items" class="rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md"></section>
    <section id="bill-pay" aria-label="Payment and total" class="rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md"></section>`;
}

function renderInvoiceParts() {
  const c = state.cart;
  $('#inv-meta').innerHTML = `
    <button type="button" data-act="edit-customer" class="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-full bg-light-surface-container-lowest text-light-on-surface shadow-sm hover:bg-light-surface-container-low min-w-0">
      ${icon(c.customer ? 'person' : 'person_add', 'text-title-md text-light-primary')}
      <span class="font-label text-label-md truncate">${c.customer ? esc(c.customer.name) : 'Walk-in Customer'}</span>
    </button>
    <span class="font-mono text-mono-sm text-light-on-surface-variant">#INV-${state.seq}</span>`;

  const lines = c.items.map((it, i) => {
    const p = it.pid ? product(it.pid) : null;
    const warn = p && it.qty > p.stock ? `<p class="font-label text-label-sm text-warning tabular-nums">Stock me sirf ${nf.format(Math.max(0, p.stock))}</p>` : '';
    return `<div class="flex items-center justify-between gap-gutter-sm ${i ? 'pt-gutter-sm border-t border-light-outline-variant/30' : ''}">
      <div class="min-w-0">
        <p class="font-label text-label-lg text-light-on-surface">${esc(it.name)}</p>
        <p class="font-body text-body-sm text-light-on-surface-variant tabular-nums">${rs(it.price)} × ${nf.format(it.qty)}</p>${warn}
      </div>
      <div class="flex items-center gap-gutter-sm shrink-0">
        <div class="flex items-center gap-1.5 bg-light-surface-container-low rounded-full px-1.5 py-1">
          <button type="button" data-act="cart-step" data-k="${it.key}" data-d="-1" aria-label="Decrease quantity" class="w-8 h-8 rounded-full bg-light-surface-container-lowest text-light-on-surface flex items-center justify-center">${icon(it.qty <= 1 ? 'delete' : 'remove', 'text-body-md')}</button>
          <button type="button" data-act="cart-qty" data-k="${it.key}" class="font-label text-label-md min-w-[20px] text-center tabular-nums" aria-label="Set quantity">${nf.format(it.qty)}</button>
          <button type="button" data-act="cart-step" data-k="${it.key}" data-d="1" aria-label="Increase quantity" class="w-8 h-8 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center">${icon('add', 'text-body-md')}</button>
        </div>
        <span class="font-title text-title-md text-light-on-surface min-w-[56px] text-right tabular-nums">${rs(it.price * it.qty)}</span>
      </div></div>`;
  }).join('');

  $('#bill-items').innerHTML = `
    <div class="flex items-center justify-between pb-gutter-sm border-b border-light-outline-variant/40">
      <h2 class="font-title text-title-md text-light-on-surface">Bill Items</h2>
      ${c.items.length ? `<button type="button" data-act="clear-cart" class="font-label text-label-md text-light-error min-h-[32px]">Clear</button>` : '<span class="font-label text-label-sm text-light-on-surface-variant">Qty &amp; Amount</span>'}
    </div>
    ${lines || `<div class="py-gutter-lg flex flex-col items-center text-center gap-gutter-sm">
      <span class="text-light-on-surface-variant">${icon('shopping_basket', 'text-headline-lg')}</span>
      <p class="font-body text-body-md text-light-on-surface-variant">Bill khaali hai. Upar item search karo ya barcode scan karo.</p>
      <a href="#/scan?mode=bill" class="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-full bg-light-primary text-light-on-primary">${icon('qr_code_scanner', 'text-title-md')}<span class="font-label text-label-md">Scan Item</span></a></div>`}`;

  const t = cartTotals();
  const modeBtn = (m) => `<button type="button" data-act="set-mode" data-v="${m}" aria-pressed="${c.mode === m}" class="flex-1 py-2 px-3 min-h-[40px] rounded-full ${c.mode === m ? 'bg-light-primary text-light-on-primary' : 'bg-light-surface-container text-light-on-surface-variant'} text-center transition-colors duration-state-change ease-state-change"><span class="font-label text-label-md">${m}</span></button>`;
  const dis = !c.items.length ? 'disabled' : '';
  $('#bill-pay').innerHTML = `
    <div class="flex items-center gap-gutter-sm">${['UPI', 'Cash', 'Udhar'].map(modeBtn).join('')}</div>
    <div class="flex flex-col gap-gutter-xs pt-gutter-sm border-t border-light-outline-variant/40">
      <div class="flex items-center justify-between">
        <span class="font-body text-body-md text-light-on-surface-variant tabular-nums">Subtotal (${nf.format(t.units)} units)</span>
        <span class="font-body text-body-md text-light-on-surface tabular-nums">${rs(t.subtotal)}</span>
      </div>
      <div class="flex items-center justify-between">
        <button type="button" data-act="edit-discount" class="font-body text-body-md text-light-primary min-h-[32px]" ${dis}>${t.discount ? 'Discount' : '+ Add discount'}</button>
        <span class="font-body text-body-md text-light-on-surface tabular-nums">${t.discount ? '− ' + rs(t.discount) : ''}</span>
      </div>
      <div class="flex items-center justify-between">
        <span class="font-title text-title-lg text-light-on-surface">Grand Total</span>
        <span class="font-headline text-headline-lg-mobile text-light-primary tabular-nums">${rs(t.total)}</span>
      </div>
    </div>
    ${c.mode === 'UPI' && c.items.length ? `<button type="button" data-act="show-qr" class="inline-flex items-center justify-center gap-2 min-h-[44px] rounded bg-light-surface-container text-light-on-surface hover:bg-light-surface-container-high">${icon('qr_code_2', 'text-title-md')}<span class="font-label text-label-lg">Show UPI QR for ${rs(t.total)}</span></button>` : ''}
    <div class="grid grid-cols-3 gap-gutter-sm">
      <button type="button" data-act="bill-save" ${dis} class="col-span-1 inline-flex items-center justify-center min-h-[48px] px-3 py-3 rounded bg-light-secondary-container text-light-on-secondary-container hover:opacity-90 disabled:opacity-50"><span class="font-label text-label-lg">Save</span></button>
      <button type="button" data-act="bill-generate" ${dis} class="col-span-2 inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-3 rounded bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container active:scale-[0.98] transition-transform duration-state-change ease-state-change disabled:opacity-50">${icon('share')}<span class="font-label text-label-lg">Generate Bill</span></button>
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
    <button type="button" data-act="cart-add" data-id="${p.id}" class="w-full text-left px-gutter-lg py-gutter-md min-h-[48px] flex items-center justify-between gap-gutter-sm hover:bg-light-surface-container-low border-b border-light-outline-variant/30">
      <span class="min-w-0"><span class="block font-label text-label-lg text-light-on-surface truncate">${esc(p.name)}</span>
      <span class="block font-body text-body-sm ${p.stock <= 0 ? 'text-light-error' : 'text-light-on-surface-variant'} tabular-nums">${p.stock <= 0 ? 'Out of stock' : nf.format(p.stock) + ' in stock'}</span></span>
      <span class="font-title text-title-md text-light-primary tabular-nums">${rs(p.price)}</span></button>`).join('')
    + `<button type="button" data-act="custom-item" data-v="${esc(q)}" class="w-full text-left px-gutter-lg py-gutter-md min-h-[48px] flex items-center gap-gutter-sm text-light-primary hover:bg-light-surface-container-low">${icon('add_circle', 'text-title-md')}<span class="font-label text-label-lg truncate">Add “${esc(q)}” as loose item</span></button>`;
  box.classList.remove('hidden');
}

function addToCart(p, qty = 1) {
  const c = state.cart;
  const ex = c.items.find((i) => i.pid === p.id);
  if (ex) ex.qty += qty;
  else c.items.push({ key: uid(), pid: p.id, name: p.name, price: p.price, qty });
  save();
}

/* Bills list */
function viewBills() {
  if (ui.query.f) { ui.billsFilter = ui.query.f; ui.query.f = null; }
  return `
    <section class="flex flex-col gap-gutter-md">
      <form role="search" onsubmit="return false;" class="w-full flex items-center gap-gutter-sm px-gutter-lg min-h-[48px] rounded-md bg-light-surface-container-lowest shadow-sm border border-light-outline-variant/50 focus-within:border-light-primary focus-within:ring-1 focus-within:ring-light-primary">
        ${icon('search', 'text-title-lg text-light-on-surface-variant')}
        <input data-input="bills-search" type="search" value="${esc(ui.billsQuery)}" aria-label="Search bills" placeholder="Bill number ya customer naam..." class="w-full bg-transparent border-none p-0 font-body text-body-md text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:ring-0">
      </form>
      <div id="bills-chips" class="flex items-center gap-gutter-sm overflow-x-auto no-scrollbar pb-1"></div>
    </section>
    <section id="bills-list" class="flex flex-col gap-gutter-lg"></section>`;
}

function renderBillsParts() {
  const all = activeBills();
  const pending = all.filter((b) => b.mode === 'Udhar' && !b.paid);
  $('#bills-chips').innerHTML = chip('All', ui.billsFilter === 'all', 'bills-filter', 'all')
    + chip('Today', ui.billsFilter === 'today', 'bills-filter', 'today')
    + chip(`Udhar baaki (${pending.length})`, ui.billsFilter === 'udhar', 'bills-filter', 'udhar');
  const q = ui.billsQuery.trim().toLowerCase();
  const today = dayKey(Date.now());
  const list = all.filter((b) => {
    if (ui.billsFilter === 'today' && dayKey(b.ts) !== today) return false;
    if (ui.billsFilter === 'udhar' && !(b.mode === 'Udhar' && !b.paid)) return false;
    if (!q) return true;
    return String(b.no).includes(q) || (b.customer?.name || 'walk-in').toLowerCase().includes(q);
  }).sort((a, b) => b.ts - a.ts);
  if (!list.length) { $('#bills-list').innerHTML = emptyBox('receipt_long', 'Koi bill nahi', ui.billsFilter === 'udhar' ? 'Koi udhar baaki nahi hai.' : 'Bills yahan dikhenge.'); return; }
  const groups = [];
  list.forEach((b) => {
    const k = dayKey(b.ts);
    let g = groups[groups.length - 1];
    if (!g || g.k !== k) { g = { k, ts: b.ts, bills: [] }; groups.push(g); }
    g.bills.push(b);
  });
  $('#bills-list').innerHTML = groups.map((g) => `
    <div class="flex flex-col gap-gutter-sm">
      <div class="flex items-center justify-between">
        <h2 class="font-title text-title-md text-light-on-surface">${dayLabel(g.ts)}</h2>
        <span class="font-label text-label-md text-light-on-surface-variant tabular-nums">${pl(g.bills.length, 'bill')} • ${rs(g.bills.reduce((s, b) => s + b.total, 0))}</span>
      </div>
      ${g.bills.map(billRow).join('')}
    </div>`).join('');
}

/* Settings */
function field(label, name, value, attrs = '') {
  return `<label class="flex flex-col gap-gutter-xs">
    <span class="font-label text-label-md text-light-on-surface-variant">${label}</span>
    <input name="${name}" value="${esc(value)}" ${attrs} class="w-full min-h-[48px] rounded bg-light-surface-container-lowest border border-light-outline-variant/60 px-gutter-md font-body text-body-lg text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary">
  </label>`;
}

let installEvt = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; if (ui.route === 'settings') route(); });

function viewSettings() {
  const s = state.shop;
  return `
    <form data-form="settings" class="rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <h2 class="font-title text-title-md text-light-on-surface">Dukaan ki details</h2>
      ${field('Shop name', 'name', s.name, 'required maxlength="60"')}
      ${field('Counter / tagline', 'counter', s.counter, 'maxlength="40"')}
      ${field('Phone (bill pe dikhega)', 'phone', s.phone, 'type="tel" inputmode="tel" maxlength="15"')}
      ${field('Address', 'address', s.address, 'maxlength="120"')}
      ${field('UPI ID (QR ke liye)', 'upi', s.upi, 'placeholder="gupta@upi" autocapitalize="off" autocomplete="off"')}
      ${field('Low stock alert (default qty)', 'lowDefault', s.lowDefault, 'type="number" inputmode="numeric" min="0"')}
      <button type="submit" class="inline-flex items-center justify-center min-h-[48px] rounded bg-light-primary text-light-on-primary font-label text-label-lg">Save Settings</button>
    </form>

    <section class="rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <h2 class="font-title text-title-md text-light-on-surface">Account &amp; Cloud</h2>
      <div class="flex items-center gap-gutter-md">
        <div class="w-10 h-10 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">${icon('person', 'text-title-lg', true)}</div>
        <div class="min-w-0"><p class="font-title text-title-md tabular-nums">${esc(cloud.user?.user_metadata?.phone || (cloud.user?.phone ? '+' + cloud.user.phone : ''))}</p>
        <p class="font-body text-body-sm text-light-on-surface-variant">Isi number se doosre phone pe login karo, sab data mil jayega</p></div>
      </div>
      <div class="rounded bg-light-surface-container-low px-gutter-md py-gutter-sm flex items-center justify-between gap-gutter-sm">
        <div id="sync-line" class="flex flex-col">${syncLine()}</div>
        <button type="button" data-act="sync-now" class="shrink-0 inline-flex items-center gap-1 min-h-[40px] px-3 rounded-full bg-light-surface-container-lowest text-light-primary shadow-sm">${icon('sync', 'text-title-md')}<span class="font-label text-label-md">Sync</span></button>
      </div>
      <button type="button" data-act="logout" class="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded bg-light-surface-container text-light-on-surface">${icon('logout', 'text-title-md')}<span class="font-label text-label-md">Logout</span></button>
    </section>

    <section class="rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <h2 class="font-title text-title-md text-light-on-surface">Data &amp; Backup</h2>
      <p class="font-body text-body-sm text-light-on-surface-variant">Data cloud me apne aap save hota hai. Chaho to ek file backup bhi rakh lo.</p>
      <div class="grid grid-cols-2 gap-gutter-sm">
        <button type="button" data-act="export" class="inline-flex items-center justify-center gap-1.5 min-h-[48px] rounded bg-light-secondary-container text-light-on-secondary-container">${icon('download', 'text-title-md')}<span class="font-label text-label-md">Backup</span></button>
        <label class="inline-flex items-center justify-center gap-1.5 min-h-[48px] rounded bg-light-surface-container text-light-on-surface cursor-pointer">${icon('upload', 'text-title-md')}<span class="font-label text-label-md">Restore</span>
          <input type="file" accept="application/json,.json" data-input="import" class="sr-only"></label>
      </div>
      <a href="#/bills" class="inline-flex items-center justify-between min-h-[48px] px-gutter-md rounded bg-light-surface-container-low text-light-on-surface"><span class="font-label text-label-lg">All Bills &amp; Udhar</span>${icon('chevron_right')}</a>
      ${installEvt ? `<button type="button" data-act="install" class="inline-flex items-center justify-center gap-1.5 min-h-[48px] rounded bg-light-primary text-light-on-primary">${icon('install_mobile', 'text-title-md')}<span class="font-label text-label-lg">Install App on Phone</span></button>` : ''}
      <button type="button" data-act="wipe" class="min-h-[44px] rounded bg-light-error-container text-light-on-error-container font-label text-label-md">Fresh Start (sab items aur bills mitao)</button>
    </section>
    <p class="font-body text-body-sm text-light-on-surface-variant text-center">KiranaKhata v1.1 • Offline-first + Cloud</p>`;
}

/* ---------------------------------------------------------------- scanner */
const scan = { stream: null, track: null, detector: null, zx: null, timer: 0, last: '', lastTs: 0, mode: 'bill', qty: 1, pid: null, code: '', torch: false, error: '', canvas: null };

function scanModesHtml() {
  const mb = (m, label) => `<button type="button" data-act="scan-mode" data-v="${m}" aria-pressed="${scan.mode === m}" class="py-2 px-4 min-h-[40px] rounded-full ${scan.mode === m ? 'bg-light-primary text-light-on-primary' : 'bg-transparent text-light-on-surface-variant'} text-center transition-colors duration-state-change ease-state-change"><span class="font-label text-label-md">${label}</span></button>`;
  return `<section aria-label="Scanner mode" id="scan-modes" class="grid grid-cols-2 gap-gutter-sm p-1 rounded-full bg-light-surface-container-low">${mb('bill', 'Add to Bill')}${mb('stock', 'Update Stock')}</section>`;
}

function viewScan() {
  if (ui.query.mode === 'stock' || ui.query.mode === 'bill') { scan.mode = ui.query.mode; ui.query.mode = null; }
  return `
    ${scanModesHtml()}

    <section aria-label="Barcode viewfinder" id="viewfinder" class="relative w-full h-[260px] rounded-lg bg-light-inverse-surface text-light-inverse-on-surface overflow-hidden shadow-sm">
      <video id="cam" playsinline muted class="absolute inset-0 w-full h-full object-cover"></video>
      <div class="absolute inset-0 flex flex-col items-center justify-center gap-gutter-md pointer-events-none">
        <div class="relative w-64 h-36 border-2 border-light-inverse-primary/70 rounded" id="reticle">
          <div class="laser absolute left-2 right-2 h-0.5 bg-light-primary-container shadow-[0_0_8px_#B84A27]" style="top:50%"></div>
        </div>
        <p id="cam-msg" class="font-body text-body-sm text-light-inverse-on-surface text-center px-gutter-lg bg-black/30 rounded-full py-1">Point camera at product barcode</p>
      </div>
      <div id="cam-off" class="absolute inset-0 hidden flex-col items-center justify-center gap-gutter-md p-gutter-xl text-center bg-light-inverse-surface">
        <span class="text-light-inverse-primary">${icon('no_photography', 'text-headline-lg')}</span>
        <p id="cam-err" class="font-body text-body-sm"></p>
        <button type="button" data-act="cam-start" class="inline-flex items-center gap-1.5 px-4 min-h-[44px] rounded-full bg-light-primary-container text-light-on-primary-container">${icon('photo_camera', 'text-title-md')}<span class="font-label text-label-md">Start Camera</span></button>
      </div>
    </section>

    <form data-form="manual-code" class="flex items-center gap-gutter-sm">
      <div class="flex-1 flex items-center gap-gutter-sm px-gutter-md min-h-[48px] rounded-md bg-light-surface-container-lowest shadow-sm border border-light-outline-variant/50 focus-within:border-light-primary">
        ${icon('qr_code_2', 'text-title-lg text-light-on-surface-variant')}
        <input name="code" type="text" inputmode="numeric" autocomplete="off" aria-label="Enter barcode number manually" placeholder="Type barcode (e.g. 8904043901015)" class="w-full bg-transparent border-none p-0 font-mono text-mono-sm text-light-on-surface placeholder:text-light-on-surface-variant/70 focus:ring-0">
      </div>
      <button type="submit" class="min-h-[48px] px-4 rounded bg-light-secondary-container text-light-on-secondary-container hover:opacity-90"><span class="font-label text-label-md">Find</span></button>
    </form>

    <label class="inline-flex items-center justify-center gap-2 min-h-[48px] rounded bg-light-surface-container-lowest text-light-on-surface shadow-sm border border-light-outline-variant/50 cursor-pointer">
      ${icon('photo_camera', 'text-title-lg text-light-primary')}<span class="font-label text-label-lg">Photo se Scan</span>
      <input type="file" accept="image/*" capture="environment" data-input="scan-photo" class="sr-only"></label>

    <section id="scan-result" aria-live="polite"></section>`;
}

function renderScanResult() {
  const box = $('#scan-result');
  if (!box) return;
  const cartN = state.cart.items.length;
  const cartLink = scan.mode === 'bill' && cartN
    ? `<a href="#/invoice" class="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded bg-light-secondary text-light-on-secondary">${icon('receipt_long', 'text-title-md')}<span class="font-label text-label-lg tabular-nums">Go to Bill • ${cartN} item${cartN === 1 ? '' : 's'} • ${rs(cartTotals().total)}</span></a>` : '';
  const auto = scan.mode === 'bill' ? `<label class="flex items-center gap-gutter-sm min-h-[40px] font-body text-body-md text-light-on-surface-variant">
      <input type="checkbox" data-input="auto-add" ${state.autoAdd ? 'checked' : ''} class="w-5 h-5 rounded text-light-primary focus:ring-light-primary"> Scan hote hi bill me jodo (fast billing)</label>` : '';

  const p = scan.pid ? product(scan.pid) : null;
  if (!scan.code) {
    box.innerHTML = `<div class="flex flex-col gap-gutter-md">${auto}<div class="rounded-md bg-light-surface-container-low p-gutter-lg flex items-center gap-gutter-md">
      <span class="text-light-on-surface-variant">${icon('barcode_reader', 'text-headline-lg-mobile')}</span>
      <p class="font-body text-body-md text-light-on-surface-variant">${scan.mode === 'bill' ? 'Item scan karo, wo bill me jud jayega.' : 'Item scan karo aur naya stock jodo.'}</p></div>${cartLink}</div>`;
    return;
  }
  if (!p) {
    const lk = scan.lookup && scan.lookup.code === scan.code ? scan.lookup : null;
    const f = lk && lk.data;
    let info;
    if (lk && lk.loading) {
      info = `<div class="flex items-center gap-gutter-sm text-light-on-surface-variant">${icon('travel_explore', 'text-title-md')}<span class="font-body text-body-md">Catalog me naam aur MRP dhoondh raha hoon…</span></div>`;
    } else if (f && f.source === 'catalog') {
      info = `<div class="rounded bg-success-container text-on-success-container p-gutter-md flex flex-col gap-gutter-xs">
        <span class="font-label text-label-sm">${icon('verified', 'text-label-lg', true)} KiranaKhata catalog me mila</span>
        <span class="font-title text-title-md">${esc(f.name)}</span>
        <span class="font-body text-body-md tabular-nums">${f.mrp != null ? 'MRP ' + rs(f.mrp) : 'MRP nahi pata'}${f.unit ? ' • ' + esc(f.unit) : ''}</span></div>
        <p class="font-body text-body-sm text-light-on-surface-variant">Bas apna rate aur stock check karke Save karo.</p>`;
    } else if (f) {
      info = `<div class="rounded bg-light-surface-container-low p-gutter-md flex flex-col gap-gutter-xs">
        <span class="font-label text-label-sm text-light-on-surface-variant">${icon('public', 'text-label-lg')} Naam online mila</span>
        <span class="font-title text-title-md">${esc(f.name)}</span></div>
        <p class="font-body text-body-sm text-light-on-surface-variant">Rate (MRP) daal ke Save karo. Agli baar sab dukaanon ko ye apne aap milega.</p>`;
    } else {
      info = `<p class="font-body text-body-sm text-light-on-surface-variant">Ye item abhi inventory me nahi hai. Ek baar naam aur rate daal do, agli baar seedha bill me judega.</p>`;
    }
    box.innerHTML = `<div class="flex flex-col gap-gutter-md">${auto}<div class="rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <div>${badge('Not in inventory', 'error')}
        <h2 class="font-title text-title-lg text-light-on-surface mt-1.5">Barcode scan ho gaya ✓</h2>
        <p class="font-mono text-mono-sm text-light-on-surface-variant">SKU ${esc(scan.code)}</p></div>
      ${info}
      <button type="button" data-act="add-product" data-code="${esc(scan.code)}" ${lk && lk.loading ? 'disabled' : ''} class="inline-flex items-center justify-center gap-2 min-h-[48px] rounded bg-light-primary text-light-on-primary disabled:opacity-60">${icon('add_box')}<span class="font-label text-label-lg">${f ? 'Add to Inventory' : 'Add New Item'}</span></button>
    </div>${cartLink}</div>`;
    return;
  }
  const st = stockStatus(p);
  const b = st === 'out' ? badge('Matched • Out of stock', 'error') : st === 'low' ? badge(`Matched • ${nf.format(p.stock)} in stock`, 'warning') : badge(`Matched • ${nf.format(p.stock)} in stock`);
  const cta = scan.mode === 'bill' ? `Add to Bill (${rs(p.price * scan.qty)})` : `Add +${nf.format(scan.qty)} to Stock`;
  box.innerHTML = `<div class="flex flex-col gap-gutter-md">${auto}
    <div class="rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-md">
      <div class="flex items-start justify-between gap-gutter-sm">
        <div class="min-w-0">${b}
          <h2 class="font-title text-title-lg text-light-on-surface mt-1.5">${esc(p.name)}</h2>
          <p class="font-mono text-mono-sm text-light-on-surface-variant">SKU ${esc(p.barcode || scan.code)}</p></div>
        <p class="font-headline text-headline-md text-light-primary tabular-nums shrink-0">${rs(p.price)}</p>
      </div>
      <div class="flex items-center justify-between gap-gutter-md pt-gutter-sm border-t border-light-outline-variant/40">
        <div class="flex items-center gap-gutter-sm bg-light-surface-container-low rounded-full px-2 py-1">
          <button type="button" data-act="scan-step" data-d="-1" aria-label="Decrease scan quantity" class="w-8 h-8 rounded-full bg-light-surface-container-lowest text-light-on-surface flex items-center justify-center">${icon('remove', 'text-title-md')}</button>
          <span class="font-title text-title-md min-w-[24px] text-center tabular-nums">${nf.format(scan.qty)}</span>
          <button type="button" data-act="scan-step" data-d="1" aria-label="Increase scan quantity" class="w-8 h-8 rounded-full bg-light-primary text-light-on-primary flex items-center justify-center">${icon('add', 'text-title-md')}</button>
        </div>
        <button type="button" data-act="scan-commit" class="flex-1 inline-flex items-center justify-center min-h-[48px] px-4 py-3 rounded bg-light-primary text-light-on-primary shadow-sm hover:bg-light-primary-container"><span class="font-label text-label-lg tabular-nums">${cta}</span></button>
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
    showCamOff(location.protocol === 'https:' || location.hostname === 'localhost' ? 'Is browser me live camera nahi chalta. "Photo se Scan" dabao ya barcode type karo.' : 'Camera ke liye app ko https link se kholo. Abhi barcode type kar sakte ho.');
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
    showCamOff(denied ? 'Camera permission nahi mili. Chrome me address bar ke 🔒 pe tap karke Camera "Allow" karo, ya "Photo se Scan" use karo.' : 'Camera nahi khul paya. "Photo se Scan" dabao ya barcode number type karo.');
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
  camMsg('Photo padh raha hoon…');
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
    else { beep(false); toast('Barcode nahi padha gaya. Barcode ko frame me bada aur saaf rakh ke photo lo.', 3500); }
  } catch { toast('Photo nahi khul payi'); }
  camMsg(scan.stream ? 'Barcode ko laal line pe rakho, 15–20 cm door' : 'Point camera at product barcode');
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
    toast(`${p.name} bill me joda • ${rs(cartTotals().total)}`);
    renderHeader(); renderNav();
  }
  renderScanResult();
}

async function toggleTorch() {
  if (!scan.track) { toast('Pehle camera chalu karo'); return; }
  const caps = scan.track.getCapabilities ? scan.track.getCapabilities() : {};
  if (!caps.torch) { toast('Is phone me torch control nahi hai'); return; }
  try {
    scan.torch = !scan.torch;
    await scan.track.applyConstraints({ advanced: [{ torch: scan.torch }] });
    renderHeader();
  } catch { scan.torch = false; toast('Torch on nahi hua'); }
}

/* ---------------------------------------------------------------- sheets */
function productSheet(p, presetCode, prefill) {
  const isNew = !p;
  const pre = prefill || {};
  p = p || { name: pre.name || '', category: pre.category || '', mrp: pre.mrp ?? '', price: pre.mrp ?? '', stock: '', unit: pre.unit || 'pack', barcode: presetCode || '', low: null };
  const units = ['pack', 'pouch', 'kg', 'g', 'litre', 'piece', 'bottle', 'box', 'dozen'];
  const body = `
    <form data-form="product" data-id="${isNew ? '' : p.id}" class="flex flex-col gap-gutter-md">
      ${field('Item name *', 'name', p.name, `required maxlength="80" placeholder="e.g. Aashirvaad Atta 5kg" ${isNew ? 'autofocus' : ''}`)}
      <label class="flex flex-col gap-gutter-xs">
        <span class="font-label text-label-md text-light-on-surface-variant">Category</span>
        <input name="category" list="cat-list" value="${esc(p.category)}" maxlength="40" placeholder="Atta & Dal" class="w-full min-h-[48px] rounded bg-light-surface-container-lowest border border-light-outline-variant/60 px-gutter-md font-body text-body-lg focus:border-light-primary focus:ring-1 focus:ring-light-primary">
        <datalist id="cat-list">${[...new Set([...CATEGORIES, ...state.products.map((x) => x.category)])].filter(Boolean).map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
      </label>
      <div class="grid grid-cols-2 gap-gutter-md">
        ${field('Selling price ₹ *', 'price', p.price, 'required type="number" inputmode="decimal" min="0" step="0.01"')}
        ${field('MRP ₹', 'mrp', p.mrp, 'type="number" inputmode="decimal" min="0" step="0.01"')}
      </div>
      <div class="grid grid-cols-2 gap-gutter-md">
        ${field(isNew ? 'Opening stock' : 'Stock', 'stock', p.stock, 'type="number" inputmode="decimal" min="0" step="any"')}
        <label class="flex flex-col gap-gutter-xs">
          <span class="font-label text-label-md text-light-on-surface-variant">Unit</span>
          <select name="unit" class="w-full min-h-[48px] rounded bg-light-surface-container-lowest border border-light-outline-variant/60 px-gutter-md font-body text-body-lg focus:border-light-primary focus:ring-1 focus:ring-light-primary">
            ${[...new Set([...units, p.unit])].map((u) => `<option ${u === p.unit ? 'selected' : ''}>${esc(u)}</option>`).join('')}
          </select>
        </label>
      </div>
      <div class="grid grid-cols-2 gap-gutter-md">
        ${field('Barcode', 'barcode', p.barcode, 'inputmode="numeric" autocomplete="off" class="font-mono"')}
        ${field('Low stock alert at', 'low', p.low ?? '', `type="number" inputmode="numeric" min="0" placeholder="${state.shop.lowDefault}"`)}
      </div>
      <button type="submit" class="inline-flex items-center justify-center min-h-[48px] rounded bg-light-primary text-light-on-primary font-label text-label-lg">${isNew ? 'Add Item' : 'Save Changes'}</button>
      ${isNew ? '' : `<button type="button" data-act="delete-product" data-id="${p.id}" class="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded text-light-error font-label text-label-lg">${icon('delete', 'text-title-md')} Delete Item</button>`}
    </form>`;
  openSheet(isNew ? 'Add Item' : 'Edit Item', body);
}

function restockSheet(p) {
  const quick = [1, 5, 10, 12, 24, 50];
  openSheet(p.stock <= 0 ? 'Order / Restock' : 'Restock', `
    <div class="rounded-md bg-light-surface-container-low p-gutter-lg flex items-center justify-between gap-gutter-md">
      <div class="min-w-0"><p class="font-title text-title-md truncate">${esc(p.name)}</p>
      <p class="font-body text-body-sm text-light-on-surface-variant tabular-nums">Abhi stock: ${nf.format(p.stock)} ${esc(p.unit)}</p></div>
      ${stockStatus(p) === 'out' ? badge('Out', 'error') : stockStatus(p) === 'low' ? badge('Low', 'warning') : badge('OK')}
    </div>
    <form data-form="restock" data-id="${p.id}" class="flex flex-col gap-gutter-md">
      <div class="flex gap-gutter-sm flex-wrap">${quick.map((q) => `<button type="button" data-act="restock-quick" data-v="${q}" class="px-4 min-h-[40px] rounded-full bg-light-surface-container text-light-on-surface font-label text-label-md tabular-nums">+${q}</button>`).join('')}</div>
      ${field('Kitna naya stock aaya?', 'add', '', 'type="number" inputmode="decimal" step="any" placeholder="0" autofocus')}
      ${field('Ya exact stock set karo', 'set', '', `type="number" inputmode="decimal" min="0" step="any" placeholder="${nf.format(p.stock)}"`)}
      <button type="submit" class="inline-flex items-center justify-center min-h-[48px] rounded bg-light-primary text-light-on-primary font-label text-label-lg">Update Stock</button>
      <button type="button" data-act="order-one" data-id="${p.id}" class="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded bg-light-surface-container-lowest text-light-on-surface shadow-sm">${icon('share', 'text-title-md')}<span class="font-label text-label-md">Supplier ko WhatsApp order</span></button>
    </form>`);
}

function customerSheet(after) {
  const c = state.cart.customer || { name: '', phone: '' };
  const known = [...new Map(state.bills.filter((b) => b.customer?.name).map((b) => [b.customer.name.toLowerCase(), b.customer])).values()].slice(0, 8);
  openSheet('Customer', `
    <form data-form="customer" data-after="${after || ''}" class="flex flex-col gap-gutter-md">
      ${field('Naam', 'name', c.name, 'maxlength="50" placeholder="e.g. Sharma Ji" autofocus')}
      ${field('Mobile (WhatsApp bill ke liye)', 'phone', c.phone, 'type="tel" inputmode="tel" maxlength="13" placeholder="98XXXXXXXX"')}
      ${known.length ? `<div class="flex flex-col gap-gutter-xs"><span class="font-label text-label-md text-light-on-surface-variant">Purane customers</span>
        <div class="flex flex-wrap gap-gutter-sm">${known.map((k) => `<button type="button" data-act="pick-customer" data-name="${esc(k.name)}" data-phone="${esc(k.phone || '')}" class="px-3 min-h-[36px] rounded-full bg-light-surface-container text-light-on-surface font-label text-label-md">${esc(k.name)}</button>`).join('')}</div></div>` : ''}
      <div class="grid grid-cols-2 gap-gutter-sm">
        <button type="button" data-act="walkin" class="min-h-[48px] rounded bg-light-surface-container text-light-on-surface-variant font-label text-label-lg">Walk-in</button>
        <button type="submit" class="min-h-[48px] rounded bg-light-primary text-light-on-primary font-label text-label-lg">Save</button>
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
    return `<a href="#/settings" data-act="go" data-to="#/settings" class="rounded-md bg-light-surface-container-low p-gutter-lg flex items-center gap-gutter-md text-light-on-surface-variant">${icon('qr_code_2')}<span class="font-body text-body-sm">UPI QR ke liye Settings me apna UPI ID daalo.</span></a>`;
  }
  return `<div class="rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col items-center gap-gutter-sm">
    <div class="w-56 h-56 [&>svg]:w-full [&>svg]:h-full">${qrSvg(upiLink(amount, note))}</div>
    <p class="font-headline text-headline-md text-light-primary tabular-nums">${rs(amount)}</p>
    <p class="font-mono text-mono-sm text-light-on-surface-variant">${esc(state.shop.upi)}</p>
    <p class="font-body text-body-sm text-light-on-surface-variant text-center">Customer kisi bhi UPI app se scan karke pay kare</p></div>`;
}

function receiptText(b) {
  const s = state.shop;
  const lines = [
    `*${s.name}*`, s.address, s.phone ? `Ph: ${s.phone}` : '',
    `Bill #${b.no} • ${dateStr(b.ts)}, ${timeStr(b.ts)}`,
    b.customer?.name ? `Customer: ${b.customer.name}` : '',
    '--------------------------',
    ...b.items.map((i) => `${i.name}\n   ${nf.format(i.qty)} x ${rs(i.price)} = ${rs(i.qty * i.price)}`),
    '--------------------------',
    b.discount ? `Subtotal: ${rs(b.subtotal)}\nDiscount: -${rs(b.discount)}` : '',
    `*Total: ${rs(b.total)}* (${b.mode}${b.mode === 'Udhar' ? (b.paid ? ', paid' : ', baaki') : ''})`,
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
    <div class="flex items-start justify-between gap-gutter-sm py-gutter-xs">
      <div class="min-w-0"><p class="font-label text-label-lg text-light-on-surface">${esc(i.name)}</p>
      <p class="font-body text-body-sm text-light-on-surface-variant tabular-nums">${rs(i.price)} × ${nf.format(i.qty)}</p></div>
      <span class="font-title text-title-md tabular-nums">${rs(i.price * i.qty)}</span></div>`).join('');
  const udharPending = b.mode === 'Udhar' && !b.paid;
  openSheet(justCreated ? 'Bill Ready' : `Bill #${b.no}`, `
    ${justCreated ? `<div class="rounded-md bg-success-container text-on-success-container px-gutter-lg py-gutter-md flex items-center gap-gutter-md">${icon('check_circle', 'text-title-lg', true)}<span class="font-label text-label-lg">Bill #${b.no} save ho gaya. Stock update ho gaya.</span></div>` : ''}
    <article class="rounded-md bg-light-surface-container-lowest p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
      <header class="text-center pb-gutter-sm border-b border-dashed border-light-outline-variant">
        <p class="font-headline text-headline-md">${esc(s.name)}</p>
        ${s.address ? `<p class="font-body text-body-sm text-light-on-surface-variant">${esc(s.address)}</p>` : ''}
        <p class="font-mono text-mono-sm text-light-on-surface-variant">#INV-${b.no} • ${dateStr(b.ts)} • ${timeStr(b.ts)}</p>
        <p class="font-body text-body-sm text-light-on-surface-variant">${esc(b.customer?.name || 'Walk-in Customer')}${b.customer?.phone ? ' • ' + esc(b.customer.phone) : ''}</p>
      </header>
      ${items}
      <div class="pt-gutter-sm border-t border-dashed border-light-outline-variant flex flex-col gap-gutter-xs">
        ${b.discount ? `<div class="flex justify-between font-body text-body-md tabular-nums"><span>Subtotal</span><span>${rs(b.subtotal)}</span></div>
        <div class="flex justify-between font-body text-body-md tabular-nums"><span>Discount</span><span>− ${rs(b.discount)}</span></div>` : ''}
        <div class="flex items-center justify-between"><span class="font-title text-title-lg">Grand Total</span><span class="font-headline text-headline-lg-mobile text-light-primary tabular-nums">${rs(b.total)}</span></div>
        <div class="flex items-center justify-between"><span class="font-body text-body-sm text-light-on-surface-variant">${unitsOf(b.items)} units</span>
          ${udharPending ? badge('Udhar baaki', 'warning') : b.mode === 'Udhar' ? badge(`Udhar paid${b.paidMode ? ' • ' + b.paidMode : ''}`) : badge(`Paid • ${b.mode}`)}</div>
      </div>
    </article>
    ${justCreated && b.mode === 'UPI' ? qrBlock(b.total, `Bill ${b.no}`) : ''}
    <div class="grid grid-cols-2 gap-gutter-sm">
      <a href="${waUrl(receiptText(b), b.customer?.phone)}" target="_blank" rel="noopener" class="col-span-2 inline-flex items-center justify-center gap-2 min-h-[48px] rounded bg-light-secondary text-light-on-secondary">${icon('chat')}<span class="font-label text-label-lg">Share on WhatsApp</span></a>
      <button type="button" data-act="print-bill" data-id="${b.id}" class="inline-flex items-center justify-center gap-1.5 min-h-[48px] rounded bg-light-surface-container text-light-on-surface">${icon('print', 'text-title-md')}<span class="font-label text-label-md">Print</span></button>
      <button type="button" data-act="share-bill" data-id="${b.id}" class="inline-flex items-center justify-center gap-1.5 min-h-[48px] rounded bg-light-surface-container text-light-on-surface">${icon('ios_share', 'text-title-md')}<span class="font-label text-label-md">More Share</span></button>
    </div>
    ${udharPending ? `<div class="grid grid-cols-2 gap-gutter-sm">
      <button type="button" data-act="mark-paid" data-id="${b.id}" data-v="Cash" class="min-h-[48px] rounded bg-success text-on-success font-label text-label-md">Paid by Cash</button>
      <button type="button" data-act="mark-paid" data-id="${b.id}" data-v="UPI" class="min-h-[48px] rounded bg-success text-on-success font-label text-label-md">Paid by UPI</button></div>` : ''}
    ${justCreated ? `<button type="button" data-act="sheet-close" class="min-h-[48px] rounded bg-light-primary text-light-on-primary font-label text-label-lg">New Bill</button>`
      : `<button type="button" data-act="cancel-bill" data-id="${b.id}" class="inline-flex items-center justify-center gap-1.5 min-h-[44px] rounded text-light-error font-label text-label-md">${icon('undo', 'text-title-md')} Cancel bill &amp; stock wapas karo</button>`}`);
}

function printBill(b) {
  const s = state.shop;
  $('#print-area').innerHTML = `
    <div style="text-align:center"><strong style="font-size:15px">${esc(s.name)}</strong><br>${esc(s.address)}${s.phone ? '<br>Ph: ' + esc(s.phone) : ''}</div>
    <hr style="border:0;border-top:1px dashed #000">
    Bill #${b.no}<br>${dateStr(b.ts)} ${timeStr(b.ts)}<br>${esc(b.customer?.name || 'Walk-in')}
    <hr style="border:0;border-top:1px dashed #000">
    <table style="width:100%;border-collapse:collapse;font-size:12px">${b.items.map((i) => `<tr><td colspan="2">${esc(i.name)}</td></tr><tr><td>${nf.format(i.qty)} x ${rs(i.price)}</td><td style="text-align:right">${rs(i.qty * i.price)}</td></tr>`).join('')}</table>
    <hr style="border:0;border-top:1px dashed #000">
    ${b.discount ? `Subtotal: ${rs(b.subtotal)}<br>Discount: -${rs(b.discount)}<br>` : ''}
    <strong style="font-size:15px">TOTAL: ${rs(b.total)}</strong><br>Payment: ${b.mode}
    <hr style="border:0;border-top:1px dashed #000">
    <div style="text-align:center">Dhanyavaad! Phir padhariye</div>`;
  window.print();
}

/* ----------------------------------------------------------- bill actions */
function finalizeBill() {
  const c = state.cart;
  if (!c.items.length) { toast('Bill me koi item nahi hai'); return null; }
  if (c.mode === 'Udhar' && !c.customer?.name) { customerSheet('udhar'); toast('Udhar ke liye customer ka naam daalo'); return null; }
  const t = cartTotals();
  const b = {
    id: uid(), no: state.seq, ts: Date.now(), customer: c.customer ? { ...c.customer } : null,
    items: c.items.map(({ pid, name, price, qty }) => ({ pid, name, price, qty })),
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
  'add-product': async (el) => {
    const code = el.dataset.code || '';
    const lk = code && scan.lookup && scan.lookup.code === code ? scan.lookup.data : null;
    productSheet(null, code, lk);
  },
  'edit-product': (el) => { const p = product(el.dataset.id); if (p) productSheet(p); },
  'delete-product': async (el) => {
    const p = product(el.dataset.id);
    if (!p || !confirm(`"${p.name}" delete karna hai?`)) return;
    state.products = state.products.filter((x) => x.id !== p.id);
    state.tombs = (state.tombs || []).concat(p.id);
    save(); await closeSheet(); toast('Item delete ho gaya'); refresh();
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
    toast(`${p.name} joda`); renderInvoiceParts(); renderNav();
  },
  'custom-item': (el) => {
    openSheet('Loose Item', `<form data-form="custom-item" class="flex flex-col gap-gutter-md">
      ${field('Item name', 'name', el.dataset.v, 'required maxlength="60"')}
      <div class="grid grid-cols-2 gap-gutter-md">
        ${field('Rate ₹', 'price', '', 'required type="number" inputmode="decimal" min="0" step="0.01" autofocus')}
        ${field('Qty', 'qty', '1', 'required type="number" inputmode="decimal" min="0.001" step="any"')}
      </div>
      <p class="font-body text-body-sm text-light-on-surface-variant">Ye item sirf is bill me jayega, inventory me nahi.</p>
      <button type="submit" class="min-h-[48px] rounded bg-light-primary text-light-on-primary font-label text-label-lg">Add to Bill</button></form>`);
  },
  'cart-step': (el) => {
    const c = state.cart, it = c.items.find((i) => i.key === el.dataset.k); if (!it) return;
    it.qty = Math.round((it.qty + Number(el.dataset.d)) * 1000) / 1000;
    if (it.qty <= 0) c.items = c.items.filter((i) => i !== it);
    save(); renderInvoiceParts(); renderNav();
  },
  'cart-qty': (el) => {
    const it = state.cart.items.find((i) => i.key === el.dataset.k); if (!it) return;
    const v = prompt(`${it.name}: quantity`, it.qty); if (v == null) return;
    const q = num(v, it.qty);
    if (q <= 0) state.cart.items = state.cart.items.filter((i) => i !== it); else it.qty = q;
    save(); renderInvoiceParts(); renderNav();
  },
  'clear-cart': () => { if (!confirm('Pura bill clear karna hai?')) return; state.cart = newCart(); save(); renderInvoiceParts(); renderNav(); },
  'set-mode': (el) => {
    state.cart.mode = el.dataset.v; save(); renderInvoiceParts();
    if (el.dataset.v === 'Udhar' && !state.cart.customer?.name) customerSheet();
  },
  'edit-customer': () => customerSheet(),
  'pick-customer': (el) => { const f = el.closest('form'); f.name.value = el.dataset.name; f.phone.value = el.dataset.phone; },
  'walkin': async () => { state.cart.customer = null; save(); await closeSheet(); renderInvoiceParts(); },
  'edit-discount': () => {
    const t = cartTotals();
    const v = prompt(`Discount ₹ (subtotal ${rs(t.subtotal)})`, t.discount || ''); if (v == null) return;
    state.cart.discount = Math.max(0, Math.min(num(v), t.subtotal)); save(); renderInvoiceParts();
  },
  'show-qr': () => { const t = cartTotals(); openSheet('UPI Payment', qrBlock(t.total, `Bill ${state.seq}`)); },
  'bill-save': () => { const b = finalizeBill(); if (b) { toast(`Bill #${b.no} saved • ${rs(b.total)}`); refresh(); } },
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
    await closeSheet(); toast(`Bill #${b.no} ka udhar clear`); refresh();
  },
  'cancel-bill': async (el) => {
    const b = state.bills.find((x) => x.id === el.dataset.id); if (!b) return;
    if (!confirm(`Bill #${b.no} cancel karna hai? Items ka stock wapas jud jayega.`)) return;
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
      toast(`${nf.format(scan.qty)} × ${p.name} bill me joda`);
    } else {
      p.stock = Math.round((p.stock + scan.qty) * 1000) / 1000; save();
      toast(`${p.name}: stock ab ${nf.format(p.stock)}`);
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
    if (!confirm('Sara data (items, bills, udhar) is phone AUR cloud dono se delete ho jayega. Pehle Backup le lo. Pakka?')) return;
    if (!(await cloudWipe())) return;
    const keep = { shop: state.shop, seq: state.seq, storeId: state.storeId, synced: { p: {}, b: {}, c: {}, shop: state.synced?.shop }, cursor: {}, tombs: [] };
    state = Object.assign(freshState(false), keep); save(); toast('Fresh start! Ab apne items jodo.'); go('#/inventory');
  },
  'sync-now': () => { if (!navigator.onLine) { toast('Internet nahi hai'); return; } sync().then(() => toast(cloud.status === 'ok' ? 'Sync ho gaya' : 'Sync nahi ho paya')); },
  'logout': () => logout(),
  'login-change': () => { cloud.login.step = 'phone'; cloud.login.error = ''; rerenderLogin(); },
  'login-resend': () => sendOtp(cloud.login.phone),
};

/* ------------------------------------------------------------ form submits */
const forms = {
  'product': async (fd, form) => {
    const id = form.dataset.id;
    const name = String(fd.get('name') || '').trim();
    const price = num(fd.get('price'), NaN);
    if (!name) return toast('Item ka naam daalo');
    if (!Number.isFinite(price) || price < 0) return toast('Sahi selling price daalo');
    const barcode = normCode(fd.get('barcode'));
    const dup = barcode && state.products.find((p) => p.id !== id && codesMatch(p.barcode, barcode));
    if (dup) return toast(`Ye barcode pehle se "${dup.name}" pe hai`);
    const lowRaw = String(fd.get('low') || '').trim();
    const data = {
      name, price, barcode,
      category: String(fd.get('category') || '').trim(),
      mrp: num(fd.get('mrp'), 0) || price,
      stock: Math.max(0, num(fd.get('stock'), 0)),
      unit: String(fd.get('unit') || 'pack'),
      low: lowRaw === '' ? null : Math.max(0, num(lowRaw)),
    };
    let p;
    if (id) { p = product(id); Object.assign(p, data); state.cart.items.forEach((i) => { if (i.pid === id) { i.name = name; i.price = price; } }); }
    else { p = { id: uid(), ...data }; state.products.push(p); }
    save();
    await closeSheet();
    toast(id ? 'Item update ho gaya' : `${name} inventory me joda`);
    if (ui.route === 'scan' && barcode) { scan.code = barcode; scan.pid = p.id; scan.qty = 1; renderScanResult(); }
    else refresh();
  },
  'restock': async (fd, form) => {
    const p = product(form.dataset.id); if (!p) return;
    const add = num(fd.get('add'), 0), setRaw = String(fd.get('set') || '').trim();
    if (setRaw !== '') p.stock = Math.max(0, num(setRaw));
    else if (add) p.stock = Math.max(0, Math.round((p.stock + add) * 1000) / 1000);
    else return toast('Quantity daalo');
    save(); await closeSheet(); toast(`${p.name}: stock ab ${nf.format(p.stock)}`); refresh();
  },
  'customer': async (fd, form) => {
    const name = String(fd.get('name') || '').trim(), phone = String(fd.get('phone') || '').trim();
    state.cart.customer = name ? { name, phone } : null;
    save(); await closeSheet(); renderInvoiceParts();
    if (form.dataset.after === 'udhar' && name) toast('Ab Generate Bill dabao');
  },
  'custom-item': async (fd) => {
    const name = String(fd.get('name') || '').trim(), price = num(fd.get('price'), NaN), qty = num(fd.get('qty'), 1);
    if (!name || !Number.isFinite(price) || qty <= 0) return toast('Naam, rate aur qty daalo');
    state.cart.items.push({ key: uid(), pid: null, name, price, qty });
    save(); await closeSheet();
    const s = $('#bill-search'); if (s) s.value = '';
    renderSuggest(); renderInvoiceParts(); renderNav();
  },
  'bill-search': () => {
    const s = $('#bill-search'); const q = s.value.trim(); if (!q) return;
    const p = findByBarcode(q) || (() => { const hits = state.products.filter((x) => x.name.toLowerCase().includes(q.toLowerCase())); return hits.length === 1 ? hits[0] : null; })();
    if (p) { addToCart(p); s.value = ''; renderSuggest(); toast(`${p.name} joda`); renderInvoiceParts(); renderNav(); }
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
  'manual-code': (fd, form) => { const c = normCode(fd.get('code')); if (!c) return; onCode(c, false); form.reset(); },
  'settings': (fd) => {
    const s = state.shop;
    s.name = String(fd.get('name') || '').trim() || s.name;
    s.counter = String(fd.get('counter') || '').trim();
    s.phone = String(fd.get('phone') || '').trim();
    s.address = String(fd.get('address') || '').trim();
    s.upi = String(fd.get('upi') || '').trim();
    s.lowDefault = Math.max(0, num(fd.get('lowDefault'), 5));
    save(); toast('Settings save ho gayi'); renderHeader();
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
        if (!confirm(`Backup me ${data.products.length} items aur ${data.bills.length} bills hain. Abhi ka data replace karna hai?`)) return;
        const base = freshState(false);
        const keep = { storeId: state.storeId, synced: { p: {}, b: {}, c: {}, shop: '' }, cursor: {}, tombs: [] };
        state = Object.assign(base, data, { shop: Object.assign(base.shop, data.shop || {}), cart: data.cart || newCart() }, keep);
        save();
        toast('Backup restore ho gaya'); go('#/home');
      } catch { toast('Ye sahi backup file nahi hai'); }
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
  else if (next === 'login') next = 'home';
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
  $('#view').className = `px-page-margin pt-gutter-lg flex flex-col ${ui.route === 'home' || ui.route === 'login' ? 'gap-section' : 'gap-gutter-lg'}`;
  if (ui.route === 'inventory') renderInventoryParts();
  if (ui.route === 'invoice') renderInvoiceParts();
  if (ui.route === 'bills') renderBillsParts();
  if (ui.route === 'scan') { renderScanResult(); if (scrollTop) startCamera(); }
  if (scrollTop) window.scrollTo(0, 0);
}

document.addEventListener('visibilitychange', () => {
  if (ui.route !== 'scan') return;
  if (document.hidden) stopCamera(); else if ($('#cam')) startCamera();
});

window.addEventListener('hashchange', route);
boot();
// Keep the clock in the invoice header fresh.
setInterval(() => { if (ui.route === 'invoice') renderHeader(); }, 30000);

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
