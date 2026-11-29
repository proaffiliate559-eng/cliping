// Simple admin: products (add / edit / delete / stock) and orders (status).
// NOTE: the password check runs in the browser, so it keeps casual visitors
// out but is not bank-grade security. For real protection, move to Supabase
// Auth (see js/db-supabase.js) or Vercel/Netlify password protection.
import { CONFIG } from '../config.js';
import { db, normalizeProduct } from '../db.js';
import { $, $$, esc, inr, icon, modal, toast, waLink, catName } from '../core.js';

const STATUSES = ['New', 'Confirmed', 'Shipped', 'Delivered'];
const STATUS_STYLE = { New: 'bg-amber-100 text-amber-800', Confirmed: 'bg-blue-100 text-blue-800', Shipped: 'bg-purple-100 text-purple-800', Delivered: 'bg-green-100 text-green-800' };

const sha256 = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, '0')).join('');

// ── Login ─────────────────────────────────────────────────────
let fails = 0;
$('#login').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (fails >= 5) { $('#pw-err').textContent = 'Too many tries. Reload the page and try again.'; return; }
  if ((await sha256($('#pw').value)) === CONFIG.adminPasswordHash) {
    sessionStorage.setItem('ag_admin', '1');
    start();
  } else {
    fails++;
    $('#pw-err').textContent = 'Wrong password';
    $('#pw').classList.add('invalid');
  }
});
$('#logout').addEventListener('click', () => { sessionStorage.removeItem('ag_admin'); location.reload(); });
if (sessionStorage.getItem('ag_admin') === '1') start();

function start() {
  $('#login').hidden = true; $('#app').hidden = false; $('#logout').hidden = false;
  $('#tabs').addEventListener('click', (e) => { const b = e.target.closest('[data-tab]'); if (b) showTab(b.dataset.tab); });
  showTab(location.hash.slice(1) || 'orders');
}
function showTab(t) {
  if (!['orders', 'products', 'settings'].includes(t)) t = 'orders';
  history.replaceState(null, '', '#' + t);
  $$('[data-tab]').forEach((b) => b.classList.toggle('tab-on', b.dataset.tab === t));
  ['orders', 'products', 'settings'].forEach((x) => ($(`#tab-${x}`).hidden = x !== t));
  ({ orders: renderOrders, products: renderProducts, settings: renderSettings })[t]();
}

// ── Orders ────────────────────────────────────────────────────
let orderFilter = 'All';
async function renderOrders() {
  const el = $('#tab-orders');
  const orders = await db.listOrders();
  const counts = Object.fromEntries(STATUSES.map((s) => [s, orders.filter((o) => o.status === s).length]));
  const list = orderFilter === 'All' ? orders : orders.filter((o) => o.status === orderFilter);
  el.innerHTML = `
    <div class="flex flex-wrap items-center gap-2">
      ${['All', ...STATUSES].map((s) => `<button data-of="${s}" class="h-10 px-4 rounded-full text-sm font-medium border ${orderFilter === s ? 'bg-brand text-white border-brand' : 'bg-white border-gray-200'}">${s} (${s === 'All' ? orders.length : counts[s]})</button>`).join('')}
      <button id="paste-order" class="h-10 px-4 rounded-full text-sm font-medium bg-white border border-dashed border-brand text-brand ml-auto">+ Add order from WhatsApp</button>
    </div>
    ${CONFIG.orders.store === 'local' ? `<p class="text-xs text-gray-500 mt-3">Orders are saved in each browser for now, so you see orders placed on <b>this</b> device. All customer orders reach you on WhatsApp; use “Add order from WhatsApp” to paste one here. Connect Supabase to see every order automatically.</p>` : ''}
    <div class="mt-4 space-y-3">${list.length ? list.map(orderCard).join('') : '<p class="text-center text-gray-500 py-10">No orders yet.</p>'}</div>`;

  el.onclick = async (e) => {
    const f = e.target.closest('[data-of]'); if (f) { orderFilter = f.dataset.of; return renderOrders(); }
    if (e.target.id === 'paste-order') return pasteOrder();
    const del = e.target.closest('[data-del-order]');
    if (del && confirm(`Delete order ${del.dataset.delOrder}?`)) { await db.deleteOrder(del.dataset.delOrder); toast('Order deleted'); renderOrders(); }
  };
  el.onchange = async (e) => {
    const s = e.target.closest('[data-status]'); if (!s) return;
    await db.updateOrder(s.dataset.status, { status: s.value });
    toast(`${s.dataset.status} → ${s.value}`);
    renderOrders();
  };
}

function customerMsg(o) {
  const first = o.customer.name.split(' ')[0];
  return {
    New: `Hi ${first}, we received your order ${o.id} (${inr(o.total)}) at Akash Garments. We will confirm shortly. 🙏`,
    Confirmed: `Hi ${first}, your order ${o.id} (${inr(o.total)}) is CONFIRMED ✅. We will dispatch it soon. Thank you for shopping with Akash Garments!`,
    Shipped: `Hi ${first}, your order ${o.id} has been SHIPPED 🚚. It will reach you soon. Payment: ${o.payment === 'upi' ? 'UPI' : 'Cash on Delivery ' + inr(o.total)}.`,
    Delivered: `Hi ${first}, your order ${o.id} is DELIVERED 🎉. Hope you love it! Please share a photo/review with us on Instagram @${CONFIG.shop.instagram}.`,
  }[o.status] || `Hi ${first}, about your order ${o.id}…`;
}

function orderCard(o) {
  const c = o.customer;
  return `<article class="bg-white rounded-2xl card p-4">
    <div class="flex flex-wrap items-center gap-2">
      <b class="text-brand">${esc(o.id)}</b>
      <span class="text-xs px-2 py-1 rounded-md font-semibold ${STATUS_STYLE[o.status] || 'bg-gray-100'}">${esc(o.status)}</span>
      <span class="text-xs text-gray-500 ml-auto">${new Date(o.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
    </div>
    <p class="mt-2 font-medium">${esc(c.name)} · <a class="text-brand" href="tel:+91${esc(c.phone)}">+91 ${esc(c.phone)}</a></p>
    <p class="text-sm text-gray-600">${esc(c.address)}${c.landmark ? ', ' + esc(c.landmark) : ''}, ${esc(c.city)} – ${esc(c.pincode)}</p>
    <ul class="text-sm mt-2 space-y-0.5">${o.items.map((i) => `<li>• ${esc(i.name)} – ${esc(i.size)} – ${esc(i.color)} × ${i.qty} = ${inr(i.price * i.qty)}</li>`).join('')}</ul>
    <p class="text-sm mt-2"><b>Total ${inr(o.total)}</b> (delivery ${inr(o.delivery)}) · ${o.payment === 'upi' ? 'UPI' : 'COD'}${o.note ? ` · Note: ${esc(o.note)}` : ''}</p>
    <div class="flex flex-wrap gap-2 mt-3">
      <label class="sr-only" for="st-${esc(o.id)}">Status</label>
      <select id="st-${esc(o.id)}" data-status="${esc(o.id)}" class="h-10 rounded-xl border border-gray-200 px-3 text-sm bg-white">${STATUSES.map((s) => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
      <a href="${waLink(customerMsg(o), '91' + c.phone)}" target="_blank" rel="noopener" class="h-10 px-3 rounded-xl bg-[#25D366] text-white text-sm font-medium inline-flex items-center gap-1.5">${icon.wa('w-4 h-4')} Message customer</a>
      <button data-del-order="${esc(o.id)}" class="h-10 px-3 rounded-xl border border-gray-200 text-sm text-gray-600 ml-auto">Delete</button>
    </div></article>`;
}

// Parse the WhatsApp order text the site generates, so the owner can log orders here
function parseOrderText(t) {
  const get = (k) => (t.match(new RegExp(`^${k}:\\s*(.+)$`, 'mi')) || [])[1]?.trim() || '';
  const num = (s) => Number(String(s).replace(/[^\d.]/g, '')) || 0;
  const items = [...t.matchAll(/^\s*\d+\.\s*(.+?)\s+–\s+Size\s+(.+?)\s+–\s+(.+?)\s+–\s+Qty\s+(\d+)\s+–\s+₹?([\d,]+)/gm)]
    .map((m) => ({ id: '', name: m[1], size: m[2], color: m[3], qty: +m[4], price: Math.round(num(m[5]) / +m[4]), image: '' }));
  const addr = get('Address');
  const pin = (addr.match(/Pincode:\s*(\d{6})/i) || [])[1] || '';
  const total = num(get('Total')), delivery = get('Delivery') === 'FREE' ? 0 : num(get('Delivery'));
  return {
    id: get('Order ID'),
    customer: { name: get('Name'), phone: get('Phone').replace(/\D/g, '').slice(-10), address: addr.replace(/,?\s*Pincode:.*$/i, ''), landmark: '', city: '', pincode: pin },
    items, delivery, total, subtotal: total - delivery,
    payment: /upi/i.test(get('Payment')) ? 'upi' : 'cod', note: get('Note'),
  };
}
function pasteOrder() {
  const m = modal('Add order from WhatsApp', `
    <p class="text-sm text-gray-600">Long-press the order message in WhatsApp → Copy → paste here.</p>
    <textarea id="paste" rows="10" class="mt-3 w-full rounded-xl border border-gray-200 p-3 text-sm" placeholder="🛍️ New Order – Akash Garments&#10;Order ID: …"></textarea>
    <button id="paste-save" class="btn-primary w-full mt-3">Save order</button>`);
  $('#paste-save', m.el).onclick = async () => {
    const o = parseOrderText($('#paste', m.el).value);
    if (!o.id || !o.items.length) return toast('Could not read this message. Paste the full order text.');
    try { await db.importOrder(o); } catch (err) { return toast(err.message); }
    m.close(); toast(`Order ${o.id} added`); renderOrders();
  };
}

// ── Products ──────────────────────────────────────────────────
let prodQuery = '';
async function renderProducts() {
  const el = $('#tab-products');
  const products = await db.getProducts();
  const q = prodQuery.toLowerCase();
  const list = products.filter((p) => !q || (p.name + p.id + p.category).toLowerCase().includes(q));
  const local = db.hasLocalProductEdits?.();
  el.innerHTML = `
    ${local ? `<div class="rounded-2xl bg-amber-50 text-amber-900 text-sm p-4 mb-4">
      <b>Your changes are saved on this device only.</b> To show them to customers, tap <b>Export products.json</b> and replace <code>data/products.json</code> in your website files (then redeploy), or manage products in a Google Sheet (see README).
      <div class="flex flex-wrap gap-2 mt-3"><button data-act="export" class="h-10 px-4 rounded-xl bg-amber-900 text-white font-medium">Export products.json</button>
      <button data-act="reset" class="h-10 px-4 rounded-xl border border-amber-900/30">Discard my changes</button></div></div>` : ''}
    <div class="flex gap-2">
      <input id="pq" type="search" value="${esc(prodQuery)}" placeholder="Search products" class="flex-1 min-w-0 h-11 rounded-xl border border-gray-200 px-3 bg-white">
      <button data-act="add" class="btn-primary !h-11 px-4 whitespace-nowrap">+ Add</button>
    </div>
    <p class="text-sm text-gray-500 mt-3">${products.length} products · ${products.filter((p) => !p.inStock).length} out of stock</p>
    <div class="mt-3 space-y-2">${list.map((p) => `
      <div class="bg-white rounded-2xl card p-2.5 flex items-center gap-3" data-id="${esc(p.id)}">
        <img src="${esc(p.images[0] || '')}" alt="" class="w-14 aspect-[4/5] rounded-lg object-cover bg-gray-100" loading="lazy">
        <div class="flex-1 min-w-0"><p class="font-medium truncate">${esc(p.name)}</p>
          <p class="text-sm text-gray-600">${inr(p.price)} <s class="text-gray-400">${inr(p.mrp)}</s> · ${esc(catName(p.category))}</p></div>
        <label class="flex flex-col items-center text-[11px] text-gray-600 gap-1 cursor-pointer">
          <input type="checkbox" data-stock class="sr-only peer" ${p.inStock ? 'checked' : ''}>
          <span class="w-11 h-6 rounded-full bg-gray-300 peer-checked:bg-green-600 relative after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:rounded-full after:bg-white after:transition-all peer-checked:after:translate-x-5"></span>
          ${p.inStock ? 'In stock' : 'Out'}</label>
        <button data-act="edit" class="h-10 px-3 rounded-xl border border-gray-200 text-sm">Edit</button>
        <button data-act="delete" class="w-10 h-10 grid place-items-center rounded-xl border border-gray-200 text-gray-500" aria-label="Delete">${icon.trash('w-4 h-4')}</button>
      </div>`).join('')}</div>`;

  $('#pq').oninput = (e) => { prodQuery = e.target.value; clearTimeout(renderProducts.t); renderProducts.t = setTimeout(async () => { await renderProducts(); const i = $('#pq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 250); };
  const save = async (next, msg) => { await db.saveProducts(next); toast(msg); renderProducts(); };
  el.onclick = async (e) => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const row = b.closest('[data-id]'); const p = row && products.find((x) => x.id === row.dataset.id);
    if (b.dataset.act === 'add') productForm(null, products, save);
    if (b.dataset.act === 'edit') productForm(p, products, save);
    if (b.dataset.act === 'delete' && confirm(`Delete "${p.name}"?`)) save(products.filter((x) => x.id !== p.id), 'Product deleted');
    if (b.dataset.act === 'export') exportJSON(products);
    if (b.dataset.act === 'reset' && confirm('Discard all product changes on this device?')) { await db.resetProducts(); toast('Reset to published products'); renderProducts(); }
  };
  el.onchange = (e) => {
    const s = e.target.closest('[data-stock]'); if (!s) return;
    const id = s.closest('[data-id]').dataset.id;
    save(products.map((x) => x.id === id ? { ...x, inStock: s.checked } : x), s.checked ? 'Marked in stock' : 'Marked out of stock');
  };
}

function productForm(p, products, save) {
  const isNew = !p;
  p = p || { id: '', name: '', category: CONFIG.categories[0].id, price: '', mrp: '', sizes: ['S', 'M', 'L', 'XL', 'XXL'], colors: [], images: [], description: '', inStock: true, newArrival: true, bestSeller: false, addedOn: new Date().toISOString().slice(0, 10) };
  const m = modal(isNew ? 'Add product' : 'Edit product', `
    <form id="pf" class="space-y-3">
      <div class="field"><label>Name</label><input name="name" required value="${esc(p.name)}"></div>
      <div class="grid grid-cols-2 gap-3">
        <div class="field"><label>Price (₹)</label><input name="price" type="number" min="1" required value="${esc(p.price)}"></div>
        <div class="field"><label>MRP (₹)</label><input name="mrp" type="number" min="1" value="${esc(p.mrp)}"></div>
      </div>
      <div class="field"><label>Category</label><select name="category">${CONFIG.categories.map((c) => `<option value="${c.id}" ${c.id === p.category ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div>
      <fieldset><legend class="text-sm font-medium mb-1">Sizes</legend><div class="flex flex-wrap gap-3">${CONFIG.allSizes.map((s) => `<label class="flex items-center gap-1.5 text-sm h-9"><input type="checkbox" name="sizes" value="${s}" class="w-5 h-5 accent-brand" ${p.sizes.includes(s) ? 'checked' : ''}>${s}</label>`).join('')}</div></fieldset>
      <div class="field"><label>Colours (comma separated)</label><input name="colors" value="${esc(p.colors.join(', '))}" placeholder="Blue, White, Maroon"></div>
      <div class="field"><label>Image paths / URLs (one per line)</label><textarea name="images" rows="3" placeholder="assets/img/p/my-kurta-1.webp">${esc(p.images.join('\n'))}</textarea>
        <p class="text-xs text-gray-500">Tip: use Settings → “Photo to WebP” to shrink phone photos first.</p></div>
      <div class="field"><label>Description</label><textarea name="description" rows="3">${esc(p.description)}</textarea></div>
      <div class="flex flex-wrap gap-4 text-sm">
        <label class="flex items-center gap-2 h-9"><input type="checkbox" name="inStock" class="w-5 h-5 accent-brand" ${p.inStock ? 'checked' : ''}> In stock</label>
        <label class="flex items-center gap-2 h-9"><input type="checkbox" name="newArrival" class="w-5 h-5 accent-brand" ${p.newArrival ? 'checked' : ''}> New arrival</label>
        <label class="flex items-center gap-2 h-9"><input type="checkbox" name="bestSeller" class="w-5 h-5 accent-brand" ${p.bestSeller ? 'checked' : ''}> Best seller</label>
      </div>
      <button class="btn-primary w-full">${isNew ? 'Add product' : 'Save changes'}</button>
    </form>`);
  $('#pf', m.el).onsubmit = (e) => {
    e.preventDefault();
    const f = e.target;
    const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    let id = p.id;
    if (isNew) { id = `${f.category.value}-${slug(f.name.value)}`; while (products.some((x) => x.id === id)) id += '-2'; }
    const np = normalizeProduct({
      ...p, id, name: f.name.value, category: f.category.value, price: f.price.value, mrp: f.mrp.value || f.price.value,
      sizes: $$('[name=sizes]:checked', f).map((c) => c.value), colors: f.colors.value, images: f.images.value,
      description: f.description.value, inStock: f.inStock.checked, newArrival: f.newArrival.checked, bestSeller: f.bestSeller.checked,
    });
    if (np.mrp < np.price) return toast('MRP should be more than price');
    if (!np.sizes.length) return toast('Select at least one size');
    m.close();
    save(isNew ? [np, ...products] : products.map((x) => x.id === p.id ? np : x), isNew ? 'Product added' : 'Product saved');
  };
}

function download(name, text, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const exportJSON = (products) => download('products.json', JSON.stringify(products, null, 2));

// ── Settings / tools ──────────────────────────────────────────
function renderSettings() {
  const el = $('#tab-settings');
  el.innerHTML = `
    <div class="grid md:grid-cols-2 gap-4">
      <div class="bg-white rounded-2xl card p-4">
        <h2 class="font-semibold">Photo to WebP</h2>
        <p class="text-sm text-gray-600 mt-1">Shrinks a phone photo (3–5 MB) to a fast-loading WebP (~60 KB). Put the file in <code>assets/img/p/</code>.</p>
        <input id="img-in" type="file" accept="image/*" multiple class="mt-3 text-sm">
        <div id="img-out" class="mt-3 space-y-2 text-sm"></div>
      </div>
      <div class="bg-white rounded-2xl card p-4">
        <h2 class="font-semibold">Change password</h2>
        <p class="text-sm text-gray-600 mt-1">Type a new password, copy the code and paste it as <code>adminPasswordHash</code> in <code>js/config.js</code>.</p>
        <input id="newpw" type="text" placeholder="New password (min 8 characters)" class="mt-3 w-full h-11 rounded-xl border border-gray-200 px-3">
        <code id="hash" class="block mt-2 text-xs break-all bg-gray-50 rounded-lg p-2 min-h-[2.5rem] select-all"></code>
      </div>
      <div class="bg-white rounded-2xl card p-4">
        <h2 class="font-semibold">Backup</h2>
        <div class="flex flex-wrap gap-2 mt-3">
          <button id="exp-p" class="h-10 px-4 rounded-xl border border-gray-200 text-sm">Export products.json</button>
          <button id="exp-o" class="h-10 px-4 rounded-xl border border-gray-200 text-sm">Export orders (CSV)</button>
          <label class="h-10 px-4 rounded-xl border border-gray-200 text-sm inline-flex items-center cursor-pointer">Import products.json<input id="imp-p" type="file" accept="application/json" class="sr-only"></label>
        </div>
      </div>
    </div>`;

  $('#newpw').oninput = async (e) => { const v = e.target.value; $('#hash').textContent = v.length >= 8 ? await sha256(v) : 'Minimum 8 characters'; };
  $('#exp-p').onclick = async () => exportJSON(await db.getProducts());
  $('#exp-o').onclick = async () => {
    const rows = [['Order ID', 'Date', 'Status', 'Name', 'Phone', 'Items', 'Total', 'Payment', 'Address', 'City', 'Pincode']];
    for (const o of await db.listOrders()) rows.push([o.id, o.createdAt, o.status, o.customer.name, o.customer.phone, o.items.map((i) => `${i.name} ${i.size} ${i.color} x${i.qty}`).join('; '), o.total, o.payment, o.customer.address, o.customer.city, o.customer.pincode]);
    download('orders.csv', rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n'), 'text/csv');
  };
  $('#imp-p').onchange = async (e) => {
    try { const data = JSON.parse(await e.target.files[0].text()); if (!Array.isArray(data)) throw 0; await db.saveProducts(data); toast(`Imported ${data.length} products`); }
    catch { toast('Invalid products.json file'); }
  };
  $('#img-in').onchange = async (e) => {
    const out = $('#img-out'); out.innerHTML = '';
    for (const file of e.target.files) {
      const bmp = await createImageBitmap(file);
      const scale = Math.min(1, 900 / bmp.width);
      const c = document.createElement('canvas'); c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.75));
      const name = file.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-') + '.webp';
      const url = URL.createObjectURL(blob);
      out.insertAdjacentHTML('beforeend', `<div class="flex items-center gap-2"><img src="${url}" class="w-10 h-12 object-cover rounded"><span class="flex-1 truncate">${esc(name)} · ${Math.round(blob.size / 1024)} KB</span><a href="${url}" download="${esc(name)}" class="text-brand font-medium">Download</a></div>`);
    }
  };
}
