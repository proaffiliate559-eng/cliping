import { CONFIG } from '../config.js';
import { db } from '../db.js';
import { $, esc, icon, layout, productCard, skeletonGrid, toast } from '../core.js';

layout('home');

// ── Banner slider (CSS scroll-snap + light autoplay) ─────────
const slider = $('#slider'), dots = $('#dots');
slider.innerHTML = CONFIG.banners.map((b, i) => `
  <a href="${esc(b.href)}" class="snap-center shrink-0 w-full rounded-3xl text-white p-6 md:p-10 min-h-[170px] md:min-h-[260px] flex flex-col justify-center" style="background:${b.bg}" aria-label="${esc(b.title)}">
    <span class="text-xs font-semibold uppercase tracking-wider text-white/80">Offer ${i + 1}/${CONFIG.banners.length}</span>
    <span class="text-2xl md:text-4xl font-bold mt-1">${esc(b.title)}</span>
    <span class="mt-1 text-white/90 md:text-lg">${esc(b.sub)}</span>
    <span class="mt-4 inline-flex self-start items-center bg-white text-ink text-sm font-semibold px-5 h-11 rounded-full">${esc(b.cta)} →</span>
  </a>`).join('');
dots.innerHTML = CONFIG.banners.map((_, i) => `<button class="h-2 rounded-full transition-all ${i ? 'w-2 bg-gray-300' : 'w-6 bg-brand'}" aria-label="Go to offer ${i + 1}" data-i="${i}"></button>`).join('');
let cur = 0;
const go = (i) => slider.scrollTo({ left: slider.clientWidth * i + i * 12, behavior: 'smooth' });
dots.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); });
slider.addEventListener('scroll', () => {
  const i = Math.round(slider.scrollLeft / (slider.clientWidth + 12));
  if (i === cur) return; cur = i;
  [...dots.children].forEach((d, j) => d.className = `h-2 rounded-full transition-all ${j === i ? 'w-6 bg-brand' : 'w-2 bg-gray-300'}`);
}, { passive: true });
let timer = setInterval(() => go((cur + 1) % CONFIG.banners.length), 4500);
slider.addEventListener('touchstart', () => clearInterval(timer), { passive: true, once: true });

// ── Category tiles ───────────────────────────────────────────
$('#cats').innerHTML = CONFIG.categories.map((c) => `
  <a href="category.html?c=${c.id}" class="flex flex-col items-center text-center gap-1.5">
    <span class="w-full aspect-square rounded-2xl overflow-hidden card bg-gray-50"><img src="assets/img/c/${c.id}.webp" alt="" width="150" height="150" class="w-full h-full object-cover" decoding="async"></span>
    <span class="text-[12px] md:text-sm font-medium leading-tight">${esc(c.name)}</span>
  </a>`).join('');

// ── Product grids ────────────────────────────────────────────
$('#new').innerHTML = skeletonGrid(4);
$('#best').innerHTML = skeletonGrid(4);
const ig = CONFIG.shop.instagram;
$('#ig-link').href = `https://instagram.com/${ig}`;
$('#ig-link').innerHTML = `${icon.insta('w-5 h-5')} @${esc(ig)}`;

try {
  const products = await db.getProducts();
  const byNew = [...products].sort((a, b) => (b.newArrival - a.newArrival) || String(b.addedOn).localeCompare(String(a.addedOn)));
  const best = products.filter((p) => p.bestSeller && p.inStock);
  $('#new').innerHTML = byNew.slice(0, 8).map((p, i) => productCard(p, { eager: i < 2 })).join('');
  $('#best').innerHTML = (best.length ? best : products).slice(0, 8).map((p) => productCard(p)).join('');
  $('#ig-grid').innerHTML = products.slice(0, 6).map((p) => `<a href="https://instagram.com/${ig}" target="_blank" rel="noopener" class="aspect-square rounded-xl overflow-hidden bg-gray-50" aria-label="See on Instagram"><img src="${esc(p.images[1] || p.images[0])}" alt="" loading="lazy" decoding="async" width="200" height="200" class="w-full h-full object-cover"></a>`).join('');
} catch (e) {
  console.error(e);
  $('#new').innerHTML = '<p class="col-span-full text-gray-500">Could not load products. Please check your internet and refresh.</p>';
  $('#best').innerHTML = '';
  toast('Network problem. Please refresh.');
}
