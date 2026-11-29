import { db } from '../db.js';
import { $, esc, inr, icon, layout, cart, totals } from '../core.js';

layout('cart', { footer: false });

function render(items = cart.items()) {
  const el = $('#cart');
  if (!items.length) {
    el.innerHTML = `<div class="text-center py-16"><p class="text-5xl">🛍️</p><p class="font-semibold mt-3">Your cart is empty</p>
      <p class="text-sm text-gray-500">आपका कार्ट खाली है</p><a href="category.html" class="btn-primary inline-flex px-8 mt-6">Start Shopping</a></div>`;
    return;
  }
  const t = totals(items);
  const oos = items.some((i) => i.inStock === false);
  el.innerHTML = `
    <ul class="space-y-3">${items.map((i) => `
      <li class="flex gap-3 rounded-2xl card p-2.5" data-key="${esc(i.key)}">
        <a href="product.html?id=${encodeURIComponent(i.id)}" class="shrink-0 w-24 aspect-[4/5] rounded-xl overflow-hidden bg-gray-50"><img src="${esc(i.image)}" alt="${esc(i.name)}" width="96" height="120" class="w-full h-full object-cover" loading="lazy"></a>
        <div class="flex-1 min-w-0 flex flex-col">
          <div class="flex gap-2"><a href="product.html?id=${encodeURIComponent(i.id)}" class="font-medium text-[15px] leading-snug line-clamp-2 mr-auto">${esc(i.name)}</a>
            <button data-remove class="w-9 h-9 -mt-1 -mr-1 grid place-items-center rounded-full text-gray-500 hover:bg-gray-100 shrink-0" aria-label="Remove ${esc(i.name)}">${icon.trash('w-5 h-5')}</button></div>
          <p class="text-sm text-gray-600">Size: <b>${esc(i.size)}</b> · Colour: <b>${esc(i.color)}</b></p>
          ${i.inStock === false ? '<p class="text-sm text-red-600 font-medium">Out of stock: please remove</p>' : ''}
          <div class="mt-auto pt-2 flex items-center justify-between">
            <div class="flex items-center rounded-xl border border-gray-200">
              <button data-dec class="w-10 h-10 grid place-items-center" aria-label="Decrease quantity">${icon.minus('w-4 h-4')}</button>
              <span class="w-7 text-center font-semibold">${i.qty}</span>
              <button data-inc class="w-10 h-10 grid place-items-center" aria-label="Increase quantity">${icon.plus('w-4 h-4')}</button>
            </div>
            <span class="font-semibold">${inr(i.price * i.qty)}</span>
          </div>
        </div>
      </li>`).join('')}</ul>

    ${t.toFree ? `<p class="mt-4 rounded-xl bg-brand-50 text-brand text-sm font-medium p-3 text-center">Add ${inr(t.toFree)} more for FREE delivery 🚚</p>` : ''}

    <div class="mt-4 rounded-2xl card p-4 space-y-2 text-[15px]">
      <div class="flex justify-between"><span>Subtotal</span><span>${inr(t.subtotal)}</span></div>
      <div class="flex justify-between"><span>Delivery charge</span><span>${t.delivery ? inr(t.delivery) : '<b class="text-green-700">FREE</b>'}</span></div>
      <div class="flex justify-between text-lg font-semibold pt-2 border-t border-gray-100"><span>Total</span><span>${inr(t.total)}</span></div>
    </div>
    <div class="sticky bottom-16 md:bottom-0 bg-white py-3 mt-2">
      ${oos ? '<p class="text-sm text-red-600 mb-2 text-center">Remove out-of-stock items to continue</p>' : ''}
      <a href="${oos ? '#' : 'checkout.html'}" class="btn-primary w-full ${oos ? 'opacity-50 pointer-events-none' : ''}">Checkout · ${inr(t.total)}</a>
      <a href="category.html" class="block text-center text-sm font-medium text-gray-600 py-3">Continue shopping</a>
    </div>`;
}

$('#cart').addEventListener('click', (e) => {
  const li = e.target.closest('[data-key]'); if (!li) return;
  const key = li.dataset.key, item = cart.items().find((i) => i.key === key);
  if (!item) return;
  if (e.target.closest('[data-remove]')) cart.remove(key);
  else if (e.target.closest('[data-inc]')) cart.setQty(key, item.qty + 1);
  else if (e.target.closest('[data-dec]')) item.qty > 1 ? cart.setQty(key, item.qty - 1) : cart.remove(key);
  else return;
  render();
});

render();
// refresh prices / stock from the latest catalogue
try { render(cart.sync(await db.getProducts())); } catch {}
