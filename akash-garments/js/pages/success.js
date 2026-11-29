import { CONFIG } from '../config.js';
import { db } from '../db.js';
import { $, esc, inr, icon, layout, param } from '../core.js';
import { shopWhatsAppUrl, upiLink } from '../orders.js';

layout('', { footer: false });

const id = param('id');
let order = null;
try { const s = JSON.parse(sessionStorage.getItem('ag_last_order') || 'null'); if (s?.id === id) order = s; } catch {}
if (!order && id) order = await db.getOrder(id);

if (!order) {
  $('#out').innerHTML = `<div class="text-center py-10"><h1 class="text-xl font-semibold">Order not found</h1>
    <p class="text-gray-600 mt-2">If you placed an order, please check your WhatsApp or message us.</p>
    <a href="index.html" class="btn-primary inline-flex px-8 mt-6">Go to Home</a></div>`;
} else {
  const wa = shopWhatsAppUrl(order);
  $('#out').innerHTML = `
    <div class="text-center">
      <div class="w-20 h-20 mx-auto rounded-full bg-green-100 text-green-700 grid place-items-center">${icon.check('w-10 h-10')}</div>
      <h1 class="text-2xl font-semibold mt-4">Thank you, ${esc(order.customer.name.split(' ')[0])}!</h1>
      <p class="text-gray-600 mt-1">Order ID</p>
      <p class="text-2xl font-bold tracking-wide text-brand select-all">${esc(order.id)}</p>
      <p class="mt-4 rounded-2xl bg-green-50 text-green-800 p-4 font-medium">Your order has been sent on WhatsApp. We will confirm shortly.<br>
        <span class="text-sm font-normal">आपका ऑर्डर व्हाट्सएप पर भेज दिया गया है। हम जल्द ही कन्फर्म करेंगे।</span></p>
    </div>

    <a href="${wa}" target="_blank" rel="noopener" class="btn-wa w-full mt-5">${icon.wa('w-6 h-6')} Didn't open? Send order on WhatsApp</a>
    <p class="text-xs text-gray-500 text-center mt-2">Make sure you press <b>Send</b> in WhatsApp so we receive your order.</p>

    ${order.payment === 'upi' ? `
    <div class="mt-6 rounded-2xl card p-4 text-center">
      <p class="font-semibold">Pay ${inr(order.total)} by UPI</p>
      <p class="text-sm text-gray-600 mt-1">UPI ID: <b class="select-all">${esc(CONFIG.shop.upiId)}</b></p>
      <a href="${upiLink(order)}" class="btn-primary w-full mt-3">Pay with GPay / PhonePe / Paytm</a>
      <p class="text-xs text-gray-500 mt-2">After paying, send the payment screenshot on WhatsApp.</p>
    </div>` : ''}

    <div class="mt-6 rounded-2xl card p-4">
      <h2 class="font-semibold">Order summary</h2>
      <ul class="mt-3 space-y-3">${order.items.map((i) => `
        <li class="flex gap-3 items-center"><img src="${esc(i.image)}" alt="" width="48" height="60" class="w-12 aspect-[4/5] rounded-lg object-cover bg-gray-50">
          <span class="flex-1 text-sm">${esc(i.name)}<br><span class="text-gray-500">${esc(i.size)} · ${esc(i.color)} · Qty ${i.qty}</span></span>
          <span class="text-sm font-medium">${inr(i.price * i.qty)}</span></li>`).join('')}</ul>
      <div class="border-t border-gray-100 mt-3 pt-3 text-sm space-y-1">
        <div class="flex justify-between"><span>Subtotal</span><span>${inr(order.subtotal)}</span></div>
        <div class="flex justify-between"><span>Delivery</span><span>${order.delivery ? inr(order.delivery) : 'FREE'}</span></div>
        <div class="flex justify-between font-semibold text-base"><span>Total</span><span>${inr(order.total)}</span></div>
        <div class="flex justify-between"><span>Payment</span><span>${order.payment === 'upi' ? 'UPI' : 'Cash on Delivery'}</span></div>
      </div>
      <div class="border-t border-gray-100 mt-3 pt-3 text-sm text-gray-700">
        <b>Delivering to:</b> ${esc(order.customer.name)}, +91 ${esc(order.customer.phone)}<br>
        ${esc(order.customer.address)}${order.customer.landmark ? ', ' + esc(order.customer.landmark) : ''}, ${esc(order.customer.city)} – ${esc(order.customer.pincode)}
      </div>
    </div>
    <a href="index.html" class="btn-outline w-full mt-5">Continue Shopping</a>`;

  // Popup was blocked on checkout → open WhatsApp from here instead
  if (param('open') === '1') {
    history.replaceState(null, '', `success.html?id=${encodeURIComponent(order.id)}`);
    location.href = wa;
  }
}
