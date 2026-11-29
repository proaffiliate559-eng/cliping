import { CONFIG } from '../config.js';
import { db } from '../db.js';
import { $, $$, esc, icon, layout, productCard, skeletonGrid, param, catName, discount, modal } from '../core.js';

layout('cat');

const PRICES = [
  { id: 'u500', label: 'Under ₹500', min: 0, max: 499 },
  { id: '500-1000', label: '₹500 – ₹1,000', min: 500, max: 1000 },
  { id: '1000-2000', label: '₹1,000 – ₹2,000', min: 1001, max: 2000 },
  { id: '2000+', label: 'Above ₹2,000', min: 2001, max: Infinity },
];
const state = {
  c: param('c') || '',
  q: param('q') || '',
  sort: param('sort') || 'new',
  sizes: (param('size') || '').split(',').filter(Boolean),
  price: param('price') || '',
  inStock: param('stock') === '1',
};
const ON = 'bg-brand text-white border-brand', OFF = 'bg-white border-gray-200';

$('#search-ic').innerHTML = icon.search('w-5 h-5');
$('#filter-ic').innerHTML = icon.filter('w-5 h-5');
$('#q').value = state.q;
$('#sort').value = state.sort;
if (param('focus') === 'search') $('#q').focus();
$('#grid').innerHTML = skeletonGrid(6);

let products = [];

function renderChips() {
  const all = [{ id: '', name: 'All' }, ...CONFIG.categories];
  $('#chips').innerHTML = all.map((c) => `<button data-c="${c.id}" class="shrink-0 h-10 px-4 rounded-full text-sm font-medium border ${state.c === c.id ? ON : OFF}">${esc(c.name)}</button>`).join('');
}

function syncUrl() {
  const u = new URLSearchParams();
  if (state.c) u.set('c', state.c);
  if (state.q) u.set('q', state.q);
  if (state.sort !== 'new') u.set('sort', state.sort);
  if (state.sizes.length) u.set('size', state.sizes.join(','));
  if (state.price) u.set('price', state.price);
  if (state.inStock) u.set('stock', '1');
  const qs = u.toString();
  history.replaceState(null, '', 'category.html' + (qs ? '?' + qs : ''));
}

function render() {
  const pr = PRICES.find((p) => p.id === state.price);
  const q = state.q.trim().toLowerCase();
  const list = products.filter((p) =>
    (!state.c || p.category === state.c) &&
    (!q || `${p.name} ${p.description} ${catName(p.category)} ${p.colors.join(' ')}`.toLowerCase().includes(q)) &&
    (!state.sizes.length || state.sizes.some((s) => p.sizes.includes(s))) &&
    (!pr || (p.price >= pr.min && p.price <= pr.max)) &&
    (!state.inStock || p.inStock));
  const cmp = {
    new: (a, b) => (b.inStock - a.inStock) || String(b.addedOn).localeCompare(String(a.addedOn)),
    low: (a, b) => a.price - b.price,
    high: (a, b) => b.price - a.price,
    discount: (a, b) => discount(b) - discount(a),
  }[state.sort] || (() => 0);
  list.sort(cmp);
  const title = state.c ? catName(state.c) : state.q ? `Results for “${state.q}”` : 'All Products';
  $('#title').textContent = title;
  document.title = `${title} | Akash Garments`;
  $('#count').textContent = `${list.length} item${list.length === 1 ? '' : 's'}`;
  $('#grid').innerHTML = list.map((p, i) => productCard(p, { eager: i < 2 })).join('');
  $('#empty').hidden = list.length > 0;
  const n = state.sizes.length + (state.price ? 1 : 0) + (state.inStock ? 1 : 0);
  const badge = $('#filter-n');
  badge.textContent = n;
  badge.classList.toggle('hidden', !n);
  badge.classList.toggle('grid', !!n);
  renderChips();
  syncUrl();
}

$('#chips').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) { state.c = b.dataset.c; render(); } });
$('#sort').addEventListener('change', (e) => { state.sort = e.target.value; render(); });
let qt;
$('#q').addEventListener('input', (e) => { clearTimeout(qt); qt = setTimeout(() => { state.q = e.target.value; render(); }, 200); });
$('#clear-all').addEventListener('click', () => { Object.assign(state, { sizes: [], price: '', inStock: false, q: '' }); $('#q').value = ''; render(); });

$('#filter-btn').addEventListener('click', () => {
  const chip = (attr, val, label) => `<button type="button" ${attr}="${esc(val)}" class="h-11 px-4 rounded-xl border text-sm font-medium">${esc(label)}</button>`;
  const m = modal('Filter · फ़िल्टर', `
    <h3 class="font-medium mb-2">Size · साइज़</h3>
    <div class="flex flex-wrap gap-2">${CONFIG.allSizes.map((s) => chip('data-size', s, s)).join('')}</div>
    <h3 class="font-medium mt-5 mb-2">Price · दाम</h3>
    <div class="flex flex-wrap gap-2">${PRICES.map((p) => chip('data-price', p.id, p.label)).join('')}</div>
    <label class="flex items-center gap-3 mt-5 h-11"><input id="f-stock" type="checkbox" class="w-5 h-5 accent-brand" ${state.inStock ? 'checked' : ''}> In stock only · सिर्फ़ उपलब्ध</label>
    <div class="grid grid-cols-2 gap-3 mt-6">
      <button type="button" id="f-clear" class="btn-outline">Clear</button>
      <button type="button" id="f-apply" class="btn-primary">Show results</button>
    </div>`);
  const draft = { sizes: [...state.sizes], price: state.price };
  const setOn = (b, on) => { b.classList.remove(...(on ? OFF : ON).split(' ')); b.classList.add(...(on ? ON : OFF).split(' ')); };
  const paint = () => {
    $$('[data-size]', m.el).forEach((b) => setOn(b, draft.sizes.includes(b.dataset.size)));
    $$('[data-price]', m.el).forEach((b) => setOn(b, draft.price === b.dataset.price));
  };
  paint();
  m.el.addEventListener('click', (e) => {
    const s = e.target.closest('[data-size]'), p = e.target.closest('[data-price]');
    if (s) { const v = s.dataset.size; draft.sizes = draft.sizes.includes(v) ? draft.sizes.filter((x) => x !== v) : [...draft.sizes, v]; paint(); }
    if (p) { draft.price = draft.price === p.dataset.price ? '' : p.dataset.price; paint(); }
    if (e.target.id === 'f-clear') { draft.sizes = []; draft.price = ''; $('#f-stock', m.el).checked = false; paint(); }
    if (e.target.id === 'f-apply') { Object.assign(state, draft, { inStock: $('#f-stock', m.el).checked }); m.close(); render(); }
  });
});

try {
  products = await db.getProducts();
  render();
} catch (e) {
  console.error(e);
  $('#grid').innerHTML = '<p class="col-span-full text-gray-500 py-10 text-center">Could not load products. Please refresh.</p>';
}
