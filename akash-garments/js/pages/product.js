import { CONFIG } from '../config.js';
import { db } from '../db.js';
import { $, $$, esc, inr, icon, layout, productCard, param, catName, discount, modal, cart, toast, waLink } from '../core.js';

layout('cat');

const SIZE_CHART = `
  <p class="text-sm text-gray-600 mb-3">Measurements in inches. Between two sizes? Choose the bigger one. · दो साइज़ के बीच हों तो बड़ा साइज़ लें।</p>
  <div class="overflow-x-auto"><table class="w-full text-sm text-center border-collapse">
    <thead><tr class="bg-brand-50"><th class="p-2.5">Size</th><th class="p-2.5">Chest</th><th class="p-2.5">Waist</th><th class="p-2.5">Length</th><th class="p-2.5">Shoulder</th></tr></thead>
    <tbody>
      ${[['S', 38, 30, 27, 17], ['M', 40, 32, 28, 17.5], ['L', 42, 34, 29, 18], ['XL', 44, 36, 30, 18.5], ['XXL', 46, 38, 31, 19]]
        .map((r) => `<tr class="border-b border-gray-100">${r.map((c, i) => `<td class="p-2.5 ${i ? '' : 'font-semibold'}">${c}</td>`).join('')}</tr>`).join('')}
    </tbody></table></div>
  <p class="text-xs text-gray-500 mt-3">Kids sizes: S = 2–3 yrs, M = 4–5 yrs, L = 6–7 yrs, XL = 8–9 yrs. Need help? Message us on WhatsApp.</p>`;

const id = param('id');
let products = [];
try { products = await db.getProducts(); } catch (e) { console.error(e); }
const p = products.find((x) => x.id === id);

if (!p) {
  $('#product').outerHTML = `<div class="text-center py-20 px-4"><p class="text-4xl">😕</p><h1 class="text-xl font-semibold mt-3">Product not found</h1>
    <p class="text-gray-600 mt-1">It may have been removed. · यह प्रोडक्ट उपलब्ध नहीं है।</p><a href="category.html" class="btn-primary inline-flex px-8 mt-6">Browse products</a></div>`;
} else {
  render(p);
}

function render(p) {
  document.title = `${p.name} – ${inr(p.price)} | Akash Garments`;
  document.querySelector('meta[name=description]')?.setAttribute('content', `${p.name} at ${inr(p.price)} (MRP ${inr(p.mrp)}). ${p.description}`.slice(0, 160));
  // Product structured data for Google
  const ld = document.createElement('script');
  ld.type = 'application/ld+json';
  ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'Product', name: p.name, image: p.images.map((i) => new URL(i, location.href).href),
    description: p.description, offers: { '@type': 'Offer', priceCurrency: 'INR', price: p.price, availability: `https://schema.org/${p.inStock ? 'InStock' : 'OutOfStock'}` } });
  document.head.append(ld);

  const off = discount(p);
  const sel = { size: p.sizes.length === 1 ? p.sizes[0] : '', color: p.colors[0] || '', qty: 1 };
  const hex = (c) => CONFIG.colorHex[c] || '#ccc';
  const imgs = p.images.length ? p.images : [''];

  $('#product').innerHTML = `
    <div class="relative">
      <a href="javascript:history.back()" class="md:hidden absolute top-3 left-3 z-10 w-10 h-10 grid place-items-center rounded-full bg-white/90 shadow" aria-label="Back">${icon.back('w-5 h-5')}</a>
      <div id="gallery" class="flex overflow-x-auto snap-x snap-mandatory no-scrollbar md:rounded-3xl bg-gray-50" aria-label="Product images">
        ${imgs.map((src, i) => `<img src="${esc(src)}" alt="${esc(p.name)} – photo ${i + 1}" width="600" height="750" class="snap-center shrink-0 w-full aspect-[4/5] object-cover" ${i ? 'loading="lazy"' : 'fetchpriority="high"'} decoding="async">`).join('')}
      </div>
      ${imgs.length > 1 ? `<div id="gdots" class="absolute bottom-3 inset-x-0 flex justify-center gap-1.5">${imgs.map((_, i) => `<span class="h-2 rounded-full ${i ? 'w-2 bg-white/70' : 'w-5 bg-brand'}"></span>`).join('')}</div>` : ''}
      ${!p.inStock ? '<span class="absolute top-3 right-3 bg-ink text-white text-xs font-semibold px-3 py-1.5 rounded-lg">Out of Stock</span>' : ''}
    </div>
    ${imgs.length > 1 ? `<div class="hidden md:flex gap-3 mt-3">${imgs.map((src, i) => `<button data-thumb="${i}" class="w-20 aspect-[4/5] rounded-xl overflow-hidden border-2 ${i ? 'border-transparent' : 'border-brand'}"><img src="${esc(src)}" alt="" class="w-full h-full object-cover" loading="lazy"></button>`).join('')}</div>` : ''}

    <div class="p-4 md:p-0 md:pt-2">
      <a href="category.html?c=${p.category}" class="text-xs font-semibold uppercase tracking-wider text-brand">${esc(catName(p.category))}</a>
      <h1 class="text-xl md:text-2xl font-semibold mt-1 leading-snug">${esc(p.name)}</h1>
      <div class="flex items-baseline gap-2 mt-2 flex-wrap">
        <span class="text-2xl font-bold">${inr(p.price)}</span>
        ${p.mrp > p.price ? `<span class="text-gray-400 line-through">MRP ${inr(p.mrp)}</span><span class="text-green-700 font-semibold">${off}% OFF</span>` : ''}
      </div>
      <p class="text-xs text-gray-500 mt-1">Inclusive of all taxes · Cash on Delivery available</p>

      ${p.inStock ? '' : `<div class="mt-4 rounded-2xl bg-gray-100 p-4 text-sm"><b>Out of stock · स्टॉक खत्म</b><br>Message us and we'll tell you when it's back.
        <a class="flex items-center justify-center gap-2 mt-3 h-12 rounded-xl bg-[#25D366] text-white font-semibold" target="_blank" rel="noopener" href="${waLink(`Hi, is "${p.name}" available again?`)}">${icon.wa('w-5 h-5')} Ask on WhatsApp</a></div>`}

      <div class="mt-5">
        <div class="flex items-center justify-between"><h2 class="font-semibold">Select Size · साइज़ चुनें</h2>
          <button id="chart" class="text-sm font-medium text-brand underline underline-offset-2 py-2">Size Chart</button></div>
        <div id="sizes" class="flex flex-wrap gap-2 mt-2" role="radiogroup" aria-label="Size">
          ${(p.sizes.includes('Free Size') ? p.sizes : CONFIG.allSizes.filter((s) => s !== 'Free Size')).map((s) => {
            const ok = p.sizes.includes(s);
            return `<button type="button" role="radio" data-size="${esc(s)}" ${ok ? '' : 'disabled'} class="size-btn min-w-12 h-12 px-3 rounded-xl border text-sm font-semibold ${ok ? 'border-gray-300' : 'border-gray-100 text-gray-300 line-through'}">${esc(s)}</button>`;
          }).join('')}
        </div>
        <p id="size-err" class="text-sm text-red-600 mt-1" hidden>Please select a size · कृपया साइज़ चुनें</p>
      </div>

      ${p.colors.length ? `<div class="mt-5"><h2 class="font-semibold">Colour · रंग: <span id="color-name" class="font-normal text-gray-600">${esc(sel.color)}</span></h2>
        <div id="colors" class="flex flex-wrap gap-3 mt-2" role="radiogroup" aria-label="Colour">
          ${p.colors.map((c, i) => `<button type="button" role="radio" data-color="${esc(c)}" aria-label="${esc(c)}" class="color-btn w-11 h-11 rounded-full border-2 p-0.5 ${i ? 'border-transparent' : 'border-brand'}"><span class="block w-full h-full rounded-full border border-black/10" style="background:${hex(c)}"></span></button>`).join('')}
        </div></div>` : ''}

      <div class="mt-5 flex items-center gap-4">
        <h2 class="font-semibold">Quantity</h2>
        <div class="flex items-center rounded-xl border border-gray-200">
          <button type="button" id="dec" class="w-11 h-11 grid place-items-center" aria-label="Decrease">${icon.minus('w-4 h-4')}</button>
          <span id="qty" class="w-8 text-center font-semibold" aria-live="polite">1</span>
          <button type="button" id="inc" class="w-11 h-11 grid place-items-center" aria-label="Increase">${icon.plus('w-4 h-4')}</button>
        </div>
      </div>

      <div class="hidden md:grid grid-cols-2 gap-3 mt-6">
        <button class="btn-outline" data-act="add" ${p.inStock ? '' : 'disabled'}>Add to Cart</button>
        <button class="btn-primary" data-act="buy" ${p.inStock ? '' : 'disabled'}>Buy Now</button>
      </div>

      <div class="mt-6">
        <h2 class="font-semibold">Product details · विवरण</h2>
        <p class="text-[15px] text-gray-700 mt-1 leading-relaxed">${esc(p.description)}</p>
        <ul class="text-sm text-gray-600 mt-3 space-y-1">
          <li>✔ Cash on Delivery available</li><li>✔ Easy size exchange within 7 days</li><li>✔ Delivery charge ${inr(CONFIG.delivery.charge)}${CONFIG.delivery.freeAbove ? `, FREE above ${inr(CONFIG.delivery.freeAbove)}` : ''}</li>
        </ul>
        <a class="mt-4 inline-flex items-center gap-2 text-sm font-medium text-gray-700 py-2" target="_blank" rel="noopener" href="${waLink(`Hi, I have a question about "${p.name}" (${inr(p.price)}).\n${location.href}`)}"><span class="text-[#25D366]">${icon.wa('w-5 h-5')}</span> Ask about this product on WhatsApp</a>
      </div>
    </div>`;

  // Mobile sticky action bar (sits above the bottom nav)
  if (p.inStock) {
    const bar = document.createElement('div');
    bar.className = 'md:hidden fixed inset-x-0 bottom-16 z-30 bg-white border-t border-gray-100 px-4 py-2.5 grid grid-cols-2 gap-3 mb-[env(safe-area-inset-bottom)]';
    bar.innerHTML = `<button class="btn-outline" data-act="add">Add to Cart<small class="block text-[10px] font-normal -mt-0.5">कार्ट में डालें</small></button>
      <button class="btn-primary" data-act="buy">Buy Now<small class="block text-[10px] font-normal -mt-0.5 opacity-90">अभी खरीदें</small></button>`;
    document.body.append(bar);
    document.body.classList.add('pb-20');
    $('#wa-fab')?.classList.replace('bottom-20', 'bottom-36');
  }

  // Gallery: dots + desktop thumbnails
  const g = $('#gallery');
  g.addEventListener('scroll', () => {
    const i = Math.round(g.scrollLeft / g.clientWidth);
    $$('#gdots span').forEach((d, j) => d.className = `h-2 rounded-full ${j === i ? 'w-5 bg-brand' : 'w-2 bg-white/70'}`);
    $$('[data-thumb]').forEach((t, j) => t.classList.toggle('border-brand', j === i));
  }, { passive: true });
  $$('[data-thumb]').forEach((t) => t.addEventListener('click', () => g.scrollTo({ left: g.clientWidth * +t.dataset.thumb, behavior: 'smooth' })));

  const paintSize = () => $$('.size-btn').forEach((b) => {
    const on = b.dataset.size === sel.size;
    b.setAttribute('aria-checked', on);
    b.classList.toggle('bg-brand', on); b.classList.toggle('text-white', on); b.classList.toggle('border-brand', on);
  });
  paintSize();
  $('#sizes').addEventListener('click', (e) => { const b = e.target.closest('[data-size]'); if (b && !b.disabled) { sel.size = b.dataset.size; $('#size-err').hidden = true; paintSize(); } });
  $('#colors')?.addEventListener('click', (e) => {
    const b = e.target.closest('[data-color]'); if (!b) return;
    sel.color = b.dataset.color; $('#color-name').textContent = sel.color;
    $$('.color-btn').forEach((x) => { const on = x === b; x.classList.toggle('border-brand', on); x.classList.toggle('border-transparent', !on); x.setAttribute('aria-checked', on); });
  });
  $('#dec').addEventListener('click', () => { sel.qty = Math.max(1, sel.qty - 1); $('#qty').textContent = sel.qty; });
  $('#inc').addEventListener('click', () => { sel.qty = Math.min(10, sel.qty + 1); $('#qty').textContent = sel.qty; });
  $('#chart').addEventListener('click', () => modal('Size Chart · साइज़ चार्ट', SIZE_CHART));

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]'); if (!b || !p.inStock) return;
    if (!sel.size) {
      $('#size-err').hidden = false;
      $('#sizes').scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast('Please select a size · साइज़ चुनें');
      return;
    }
    cart.add(p, sel.size, sel.color || '-', sel.qty);
    if (b.dataset.act === 'buy') location.href = 'checkout.html';
    else toast(`Added to cart ✓ · ${p.name} (${sel.size})`);
  });

  // Related products
  const rel = products.filter((x) => x.category === p.category && x.id !== p.id).slice(0, 4);
  if (rel.length) { $('#related').innerHTML = rel.map((x) => productCard(x)).join(''); $('#related-wrap').hidden = false; }
}
