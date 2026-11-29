// Shared helpers, cart and page layout (header, bottom bar, WhatsApp button, footer)
import { CONFIG } from './config.js';
import { LS } from './db.js';

export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const inr = (n) => '₹' + Math.round(Number(n) || 0).toLocaleString('en-IN');
export const discount = (p) => p.mrp > p.price ? Math.round((1 - p.price / p.mrp) * 100) : 0;
export const param = (k) => new URLSearchParams(location.search).get(k);
export const catName = (id) => CONFIG.categories.find((c) => c.id === id)?.name || 'All Products';
export const waLink = (text, phone = CONFIG.shop.whatsapp) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;

// ── Icons (inline SVG, no icon font download) ───────────────
const svg = (d, cls = 'w-6 h-6') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
export const icon = {
  home: (c) => svg('<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', c),
  grid: (c) => svg('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>', c),
  cart: (c) => svg('<path d="M6 7h15l-1.5 9h-12z"/><path d="M6 7 5 3H2"/><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/>', c),
  x: (c) => svg('<path d="M18 6 6 18M6 6l12 12"/>', c),
  plus: (c) => svg('<path d="M12 5v14M5 12h14"/>', c),
  minus: (c) => svg('<path d="M5 12h14"/>', c),
  trash: (c) => svg('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', c),
  search: (c) => svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', c),
  filter: (c) => svg('<path d="M3 5h18M6 12h12M10 19h4"/>', c),
  back: (c) => svg('<path d="m15 18-6-6 6-6"/>', c),
  pin: (c) => svg('<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>', c),
  phone: (c) => svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>', c),
  insta: (c) => svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/>', c),
  check: (c) => svg('<path d="m5 12 5 5L20 7"/>', c),
  wa: (c = 'w-6 h-6') => `<svg class="${c}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.21c5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2m.01 1.67c4.55 0 8.24 3.69 8.24 8.24s-3.69 8.23-8.24 8.23c-1.48 0-2.94-.39-4.2-1.15l-.3-.17-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.55 3.7-8.24 8.25-8.24M8.53 7.33c-.16 0-.43.06-.66.31-.22.25-.87.85-.87 2.07 0 1.23.89 2.4 1 2.57.14.17 1.76 2.67 4.25 3.73.59.27 1.05.42 1.41.53.59.19 1.13.16 1.56.1.48-.07 1.46-.6 1.67-1.18s.21-1.07.15-1.18c-.07-.1-.23-.16-.48-.27-.25-.14-1.47-.74-1.69-.82-.23-.08-.37-.12-.56.12-.16.25-.64.81-.78.97-.15.17-.29.19-.53.07-.26-.13-1.06-.39-2-1.23-.74-.66-1.23-1.47-1.38-1.72-.12-.24-.01-.39.11-.5.11-.11.27-.29.37-.44.13-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.11-.56-1.35-.77-1.84-.2-.48-.4-.42-.56-.43-.14 0-.3-.01-.47-.01"/></svg>`,
};

// ── Cart (saved in localStorage) ────────────────────────────
const CART_KEY = 'ag_cart';
export const cart = {
  items() { return LS.get(CART_KEY, []); },
  save(items) { LS.set(CART_KEY, items); updateCartBadge(); },
  count() { return this.items().reduce((n, i) => n + i.qty, 0); },
  add(p, size, color, qty = 1) {
    const items = this.items();
    const key = `${p.id}|${size}|${color}`;
    const ex = items.find((i) => i.key === key);
    if (ex) ex.qty = Math.min(10, ex.qty + qty);
    else items.push({ key, id: p.id, name: p.name, price: p.price, mrp: p.mrp, image: p.images[0] || '', size, color, qty });
    this.save(items);
  },
  setQty(key, qty) { this.save(this.items().map((i) => i.key === key ? { ...i, qty: Math.max(1, Math.min(10, qty)) } : i)); },
  remove(key) { this.save(this.items().filter((i) => i.key !== key)); },
  clear() { this.save([]); },
  // Refresh prices/stock from the latest catalogue so stale carts stay correct
  sync(products) {
    const map = Object.fromEntries(products.map((p) => [p.id, p]));
    const items = this.items().filter((i) => map[i.id]).map((i) => ({ ...i, price: map[i.id].price, mrp: map[i.id].mrp, name: map[i.id].name, inStock: map[i.id].inStock }));
    this.save(items);
    return items;
  },
};
export function totals(items) {
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const { charge, freeAbove } = CONFIG.delivery;
  const delivery = subtotal === 0 || (freeAbove && subtotal >= freeAbove) ? 0 : charge;
  return { subtotal, delivery, total: subtotal + delivery, toFree: freeAbove && subtotal < freeAbove ? freeAbove - subtotal : 0 };
}
export function updateCartBadge() {
  const n = cart.count();
  $$('[data-cart-count]').forEach((el) => { el.textContent = n; el.hidden = n === 0; });
}

// ── UI bits ─────────────────────────────────────────────────
export function toast(msg) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.className = 'fixed left-1/2 -translate-x-1/2 bottom-24 md:bottom-8 z-[60] bg-ink text-white text-sm font-medium px-4 py-3 rounded-xl shadow-lg max-w-[90vw] text-center';
  t.textContent = msg; t.hidden = false;
  clearTimeout(t._t); t._t = setTimeout(() => (t.hidden = true), 2200);
}

export function modal(title, html) {
  const m = document.createElement('div');
  m.className = 'fixed inset-0 z-[70] flex items-end md:items-center justify-center bg-black/50';
  m.innerHTML = `<div class="bg-white w-full min-w-0 md:max-w-lg rounded-t-3xl md:rounded-3xl max-h-[85vh] overflow-auto p-5" role="dialog" aria-modal="true" aria-label="${esc(title)}">
    <div class="flex items-center justify-between mb-4"><h2 class="text-lg font-semibold">${esc(title)}</h2>
    <button class="w-10 h-10 grid place-items-center rounded-full bg-gray-100" data-close aria-label="Close">${icon.x('w-5 h-5')}</button></div>${html}</div>`;
  const close = () => { m.remove(); document.body.style.overflow = ''; };
  m.addEventListener('click', (e) => { if (e.target === m || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', k); } });
  document.body.append(m); document.body.style.overflow = 'hidden';
  return { el: m, close };
}

export function productCard(p, { eager = false } = {}) {
  const off = discount(p);
  return `<a href="product.html?id=${encodeURIComponent(p.id)}" class="card group block bg-white rounded-2xl overflow-hidden">
    <div class="relative aspect-[4/5] bg-gray-50">
      <img src="${esc(p.images[0] || '')}" alt="${esc(p.name)}" width="300" height="375" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" class="w-full h-full object-cover ${p.inStock ? '' : 'opacity-60'}">
      ${!p.inStock ? '<span class="absolute top-2 left-2 bg-ink/90 text-white text-[11px] font-semibold px-2 py-1 rounded-md">Out of Stock</span>'
        : off ? `<span class="absolute top-2 left-2 bg-brand text-white text-[11px] font-semibold px-2 py-1 rounded-md">${off}% OFF</span>` : ''}
    </div>
    <div class="p-2.5">
      <h3 class="text-sm font-medium leading-snug line-clamp-2 min-h-[2.5em]">${esc(p.name)}</h3>
      <div class="mt-1 flex items-baseline gap-1.5 flex-wrap">
        <span class="font-semibold text-[15px]">${inr(p.price)}</span>
        ${p.mrp > p.price ? `<span class="text-xs text-gray-400 line-through">${inr(p.mrp)}</span>` : ''}
      </div>
    </div></a>`;
}

export const skeletonGrid = (n = 4) => Array.from({ length: n }, () =>
  '<div class="rounded-2xl overflow-hidden bg-white card"><div class="aspect-[4/5] bg-gray-100 animate-pulse"></div><div class="p-2.5 space-y-2"><div class="h-3 bg-gray-100 rounded w-4/5"></div><div class="h-3 bg-gray-100 rounded w-1/3"></div></div></div>').join('');

// ── Layout ──────────────────────────────────────────────────
function header() {
  const links = [['index.html', 'Home'], ['category.html', 'Shop'], ...CONFIG.categories.slice(0, 5).map((c) => [`category.html?c=${c.id}`, c.name]), ['about.html', 'Contact']];
  return `<div class="max-w-6xl mx-auto px-4 h-14 flex items-center gap-3">
    <a href="index.html" class="flex items-center gap-2 mr-auto" aria-label="${esc(CONFIG.shop.name)} home">
      <span class="w-9 h-9 rounded-xl bg-brand text-white grid place-items-center font-bold text-sm">AG</span>
      <span class="font-bold text-lg tracking-tight">Akash <span class="text-brand">Garments</span></span>
    </a>
    <nav class="hidden md:flex gap-5 text-sm font-medium">${links.map(([h, t]) => `<a class="hover:text-brand" href="${h}">${t}</a>`).join('')}</nav>
    <a href="category.html?focus=search" class="w-10 h-10 grid place-items-center rounded-full hover:bg-gray-100" aria-label="Search">${icon.search('w-[22px] h-[22px]')}</a>
    <a href="cart.html" class="relative w-10 h-10 grid place-items-center rounded-full hover:bg-gray-100" aria-label="Cart">${icon.cart('w-[22px] h-[22px]')}
      <span data-cart-count hidden class="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 rounded-full bg-brand text-white text-[11px] font-bold grid place-items-center">0</span></a>
  </div>`;
}

function bottomBar(active) {
  const item = (key, href, ic, label, extra = '') => `<a href="${href}" ${extra} class="relative flex flex-col items-center justify-center gap-0.5 flex-1 h-full text-[11px] font-medium ${active === key ? 'text-brand' : 'text-gray-600'}">${ic}<span>${label}</span></a>`;
  return `<div class="grid grid-cols-4 h-16">
    ${item('home', 'index.html', icon.home(), 'Home')}
    ${item('cat', 'category.html', icon.grid(), 'Categories')}
    ${item('cart', 'cart.html', `<span class="relative">${icon.cart()}<span data-cart-count hidden class="absolute -top-1.5 -right-2.5 min-w-5 h-5 px-1 rounded-full bg-brand text-white text-[10px] font-bold grid place-items-center">0</span></span>`, 'Cart')}
    ${item('wa', waLink('Hi Akash Garments, I want to know more about your products.'), `<span class="text-[#25D366]">${icon.wa()}</span>`, 'WhatsApp', 'target="_blank" rel="noopener"')}
  </div>`;
}

function footer() {
  const s = CONFIG.shop;
  return `<div class="max-w-6xl mx-auto px-4 py-10 grid gap-8 md:grid-cols-3 text-sm">
    <div><div class="font-bold text-lg">Akash <span class="text-brand">Garments</span></div>
      <p class="mt-2 text-gray-600">${esc(s.tagline)}. Trusted family clothing store. Cash on Delivery available.</p></div>
    <div><div class="font-semibold mb-2">Visit our shop · दुकान का पता</div>
      <p class="text-gray-600 flex gap-2">${icon.pin('w-5 h-5 shrink-0 text-brand')}<span>${esc(s.address)}, ${esc(s.city)}, ${esc(s.state)} – ${esc(s.pincode)}</span></p>
      <p class="text-gray-600 mt-2">${esc(s.hours)}</p></div>
    <div><div class="font-semibold mb-2">Contact · संपर्क</div>
      <a class="flex gap-2 py-1.5 text-gray-700" href="tel:${s.phone.replace(/\s/g, '')}">${icon.phone('w-5 h-5 text-brand')} ${esc(s.phone)}</a>
      <a class="flex gap-2 py-1.5 text-gray-700" href="${waLink('Hi Akash Garments!')}" target="_blank" rel="noopener"><span class="text-[#25D366]">${icon.wa('w-5 h-5')}</span> WhatsApp us</a>
      <a class="flex gap-2 py-1.5 text-gray-700" href="https://instagram.com/${s.instagram}" target="_blank" rel="noopener">${icon.insta('w-5 h-5 text-brand')} @${esc(s.instagram)}</a>
      <a class="block py-1.5 text-gray-700 underline" href="about.html">About us & map</a></div>
  </div>
  <div class="text-center text-xs text-gray-500 pb-24 md:pb-6">© ${new Date().getFullYear()} ${esc(s.name)}. All rights reserved.</div>`;
}

export function layout(active = '', { footer: showFooter = true } = {}) {
  const h = document.createElement('header');
  h.className = 'sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-gray-100';
  h.innerHTML = header();
  document.body.prepend(h);

  const nav = document.createElement('nav');
  nav.className = 'md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-gray-200 pb-[env(safe-area-inset-bottom)]';
  nav.setAttribute('aria-label', 'Main');
  nav.innerHTML = bottomBar(active);
  document.body.append(nav);

  const fab = document.createElement('a');
  fab.id = 'wa-fab';
  fab.href = waLink('Hi Akash Garments, I have a question.');
  fab.target = '_blank'; fab.rel = 'noopener';
  fab.setAttribute('aria-label', 'Chat on WhatsApp');
  fab.className = 'fixed right-4 bottom-20 md:bottom-6 z-40 w-14 h-14 rounded-full bg-[#25D366] text-white grid place-items-center shadow-lg shadow-black/20';
  fab.innerHTML = icon.wa('w-8 h-8');
  document.body.append(fab);

  if (showFooter) {
    const f = document.createElement('footer');
    f.className = 'bg-gray-50 border-t border-gray-100 mt-12';
    f.innerHTML = footer();
    document.body.append(f);
  } else document.body.classList.add('pb-20', 'md:pb-0');
  updateCartBadge();
  // keep badges in sync across tabs
  window.addEventListener('storage', (e) => e.key === CART_KEY && updateCartBadge());
}
