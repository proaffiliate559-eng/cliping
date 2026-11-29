// ─────────────────────────────────────────────────────────────
//  Data layer. Every page talks to `db` only, never to localStorage
//  directly, so switching to Supabase / Firebase later means writing
//  one adapter with the same methods (see js/db-supabase.js).
//
//  db.getProducts()            → Product[]
//  db.saveProducts(list)       → admin: replace whole catalogue
//  db.createOrder(order)       → Order (with id + createdAt filled in)
//  db.importOrder(order)       → admin: save an order pasted from WhatsApp
//  db.getOrder(id)             → Order | null
//  db.listOrders()             → Order[] (newest first)
//  db.updateOrder(id, patch)   → Order
// ─────────────────────────────────────────────────────────────
import { CONFIG } from './config.js';

const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch {} },
};
export { LS };

const K = { products: 'ag_products_admin', cache: 'ag_products_cache', orders: 'ag_orders' };

// ── Product helpers ──────────────────────────────────────────
const list = (v) => Array.isArray(v) ? v : String(v ?? '').split(/[|,\n]/).map((s) => s.trim()).filter(Boolean);
const bool = (v, d = true) => v === undefined || v === '' ? d : v === true || /^(true|yes|1|y)$/i.test(String(v).trim());

export function normalizeProduct(p) {
  return {
    id: String(p.id).trim(),
    name: String(p.name || '').trim(),
    category: String(p.category || '').trim().toLowerCase(),
    price: Number(p.price) || 0,
    mrp: Number(p.mrp) || Number(p.price) || 0,
    sizes: list(p.sizes),
    colors: list(p.colors),
    images: list(p.images),
    description: String(p.description || ''),
    inStock: bool(p.inStock),
    newArrival: bool(p.newArrival, false),
    bestSeller: bool(p.bestSeller, false),
    addedOn: p.addedOn || '',
  };
}

// Small CSV parser (handles quoted cells) for Google Sheets "Publish to web → CSV"
function parseCSV(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.some((c) => c.trim()));
  const keys = head.map((h) => h.trim());
  return body.map((r) => Object.fromEntries(keys.map((k, i) => [k, r[i] ?? ''])));
}

async function fetchCatalogue() {
  const src = CONFIG.products;
  if (src.source === 'sheet' && src.sheetCsvUrl) {
    const res = await fetch(src.sheetCsvUrl);
    return parseCSV(await res.text());
  }
  const res = await fetch(src.jsonUrl);
  if (!res.ok) throw new Error('Could not load products');
  return res.json();
}

// ── Order ID ────────────────────────────────────────────────
// Local mode: JBR-DDMM-NNNN (date + random) so IDs from different
// customers' phones don't clash. With a database, use a DB sequence
// instead (JBR-1001, JBR-1002, …): see js/db-supabase.js.
export function makeOrderId(d = new Date()) {
  const dd = String(d.getDate()).padStart(2, '0'), mm = String(d.getMonth() + 1).padStart(2, '0');
  const rnd = String(Math.floor(1000 + Math.random() * 9000));
  return `JBR-${dd}${mm}-${rnd}`;
}

// ── Local adapter (localStorage + JSON/Sheet) ───────────────
const localAdapter = {
  async getProducts() {
    const admin = LS.get(K.products, null);          // admin edits on this device
    if (admin) return admin.map(normalizeProduct);
    try {
      const c = JSON.parse(sessionStorage.getItem(K.cache) || 'null');
      if (c) return c;
    } catch {}
    const data = (await fetchCatalogue()).map(normalizeProduct).filter((p) => p.id && p.name);
    try { sessionStorage.setItem(K.cache, JSON.stringify(data)); } catch {}
    return data;
  },
  async getFileProducts() { return (await fetchCatalogue()).map(normalizeProduct); },
  async saveProducts(products) { LS.set(K.products, products.map(normalizeProduct)); },
  async resetProducts() { LS.del(K.products); try { sessionStorage.removeItem(K.cache); } catch {} },
  hasLocalProductEdits() { return !!LS.get(K.products, null); },

  async createOrder(order) {
    const orders = LS.get(K.orders, []);
    let id = makeOrderId();
    while (orders.some((o) => o.id === id)) id = makeOrderId();
    const saved = { ...order, id, status: 'New', createdAt: new Date().toISOString() };
    orders.unshift(saved);
    LS.set(K.orders, orders.slice(0, 500));
    return saved;
  },
  // Admin: log an order that arrived on WhatsApp (keeps its original ID)
  async importOrder(order) {
    const orders = LS.get(K.orders, []);
    if (orders.some((o) => o.id === order.id)) throw new Error(`${order.id} already exists`);
    const saved = { status: 'New', createdAt: new Date().toISOString(), ...order };
    orders.unshift(saved);
    LS.set(K.orders, orders);
    return saved;
  },
  async getOrder(id) { return LS.get(K.orders, []).find((o) => o.id === id) || null; },
  async listOrders() { return LS.get(K.orders, []); },
  async updateOrder(id, patch) {
    const orders = LS.get(K.orders, []);
    const i = orders.findIndex((o) => o.id === id);
    if (i < 0) throw new Error('Order not found');
    orders[i] = { ...orders[i], ...patch, updatedAt: new Date().toISOString() };
    LS.set(K.orders, orders);
    return orders[i];
  },
  async deleteOrder(id) { LS.set(K.orders, LS.get(K.orders, []).filter((o) => o.id !== id)); },
};

// Pick adapter from config. Supabase adapter is loaded only if used.
let adapter = localAdapter;
if (CONFIG.orders.store === 'supabase' || CONFIG.products.source === 'supabase') {
  const { createSupabaseAdapter } = await import('./db-supabase.js');
  const supabaseAdapter = createSupabaseAdapter(normalizeProduct);
  adapter = { ...localAdapter };
  if (CONFIG.products.source === 'supabase') Object.assign(adapter, supabaseAdapter.products);
  if (CONFIG.orders.store === 'supabase') Object.assign(adapter, supabaseAdapter.orders);
}

export const db = adapter;
