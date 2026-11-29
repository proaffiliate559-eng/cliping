// ─────────────────────────────────────────────────────────────
//  Supabase adapter (optional). Uses the plain REST API, so no SDK
//  is downloaded. To switch on:
//   1. Create a free Supabase project, run supabase/schema.sql
//   2. Fill CONFIG.supabase.url + anonKey in js/config.js
//   3. Set CONFIG.products.source = 'supabase' and/or CONFIG.orders.store = 'supabase'
//
//  Security note: with the anon key, customers can only INSERT orders
//  and READ products (enforced by Row Level Security in schema.sql).
//  Admin writes (products, order status) need a logged-in Supabase user.
//  Swap the admin password screen for Supabase Auth (email OTP) and pass
//  the user's access token as `Authorization: Bearer <token>`.
// ─────────────────────────────────────────────────────────────
import { CONFIG } from './config.js';

const base = () => `${CONFIG.supabase.url}/rest/v1`;
function headers(extra = {}) {
  const token = sessionStorage.getItem('ag_sb_token') || CONFIG.supabase.anonKey;
  return { apikey: CONFIG.supabase.anonKey, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...extra };
}
async function req(path, opts = {}) {
  const res = await fetch(base() + path, { ...opts, headers: headers(opts.headers) });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${await res.text()}`);
  return res.status === 204 ? null : res.json();
}

// DB columns use snake_case; the site uses camelCase.
const toRow = (p) => ({ id: p.id, name: p.name, category: p.category, price: p.price, mrp: p.mrp, sizes: p.sizes, colors: p.colors,
  images: p.images, description: p.description, in_stock: p.inStock, new_arrival: p.newArrival, best_seller: p.bestSeller, added_on: p.addedOn || null });
let normalizeProduct = (p) => p;
const fromRow = (r) => normalizeProduct({ ...r, inStock: r.in_stock, newArrival: r.new_arrival, bestSeller: r.best_seller, addedOn: r.added_on });
const orderFromRow = (r) => r && ({ ...r.data, id: r.id, status: r.status, createdAt: r.created_at });

export const createSupabaseAdapter = (normalize) => (normalizeProduct = normalize, {
  products: {
    async getProducts() { return (await req('/products?select=*&order=added_on.desc')).map(fromRow); },
    async saveProducts(list) {
      // Upsert all, then delete the ones removed in admin
      await req('/products', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify(list.map(toRow)) });
      const ids = list.map((p) => `"${p.id}"`).join(',');
      await req(`/products?id=not.in.(${ids})`, { method: 'DELETE' });
    },
    hasLocalProductEdits() { return false; },
  },
  orders: {
    async createOrder(order) {
      // place_order() (schema.sql) inserts the row and returns its ID from a DB sequence: JBR-1001, JBR-1002…
      const id = await req('/rpc/place_order', { method: 'POST',
        body: JSON.stringify({ p_phone: order.customer.phone, p_total: order.total, p_data: order }) });
      return { ...order, id, status: 'New', createdAt: new Date().toISOString() };
    },
    async importOrder(order) {
      const [row] = await req('/orders', { method: 'POST', headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ id: order.id, phone: order.customer.phone, total: order.total, status: 'New', data: order }) });
      return orderFromRow(row);
    },
    async getOrder(id) {
      // Customers can't read orders under RLS, so the success page falls back to sessionStorage.
      try { const [row] = await req(`/orders?id=eq.${encodeURIComponent(id)}&select=*`); return orderFromRow(row) || null; }
      catch { return null; }
    },
    async listOrders() { return (await req('/orders?select=*&order=created_at.desc')).map(orderFromRow); },
    async updateOrder(id, patch) {
      const [row] = await req(`/orders?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ status: patch.status }) });
      return orderFromRow(row);
    },
    async deleteOrder(id) { await req(`/orders?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE' }); },
  },
});
