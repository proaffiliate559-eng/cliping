import { db, LS } from '../db.js';
import { $, $$, esc, inr, icon, layout, cart, totals, toast } from '../core.js';
import { placeOrder, shopWhatsAppUrl } from '../orders.js';

layout('cart', { footer: false });
$('#back').innerHTML = `${icon.back('w-4 h-4')} Back to cart`;

let items = cart.items();
if (!items.length) location.replace('cart.html');
try { items = cart.sync(await db.getProducts()).filter((i) => i.inStock !== false); } catch {}

const form = $('#form');
const btn = $('#place');

function renderSummary() {
  const t = totals(items);
  $('#summary').innerHTML = `
    <ul class="space-y-2 max-h-60 overflow-auto">${items.map((i) => `<li class="flex gap-2"><span class="flex-1">${esc(i.name)}<br><span class="text-gray-500 text-xs">${esc(i.size)} · ${esc(i.color)} · Qty ${i.qty}</span></span><span>${inr(i.price * i.qty)}</span></li>`).join('')}</ul>
    <div class="border-t border-gray-100 mt-3 pt-3 space-y-1">
      <div class="flex justify-between"><span>Subtotal</span><span>${inr(t.subtotal)}</span></div>
      <div class="flex justify-between"><span>Delivery</span><span>${t.delivery ? inr(t.delivery) : 'FREE'}</span></div>
      <div class="flex justify-between font-semibold text-base pt-1"><span>Total</span><span>${inr(t.total)}</span></div>
    </div>`;
  btn.innerHTML = `<span class="text-white">${icon.wa('w-5 h-5')}</span> Place Order · ${inr(t.total)}`;
  return t;
}
renderSummary();

// Remember customer details for next time (only on this phone)
const saved = LS.get('ag_customer', {});
for (const k of ['name', 'phone', 'address', 'landmark', 'city', 'pincode']) if (saved[k]) form[k].value = saved[k];

// ── Validation ────────────────────────────────────────────────
const cleanPhone = (v) => v.replace(/\D/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
const rules = {
  name: (v) => v.trim().length >= 2 || 'Please enter your full name · पूरा नाम लिखें',
  phone: (v) => /^[6-9]\d{9}$/.test(cleanPhone(v)) || 'Enter a valid 10-digit WhatsApp number · सही नंबर लिखें',
  address: (v) => v.trim().length >= 10 || 'Please enter full address (house no., street, area)',
  city: (v) => v.trim().length >= 2 || 'Please enter your city',
  pincode: (v) => /^[1-9]\d{5}$/.test(v.trim()) || 'Enter a valid 6-digit pincode · सही पिनकोड लिखें',
};
function check(name) {
  const f = form[name], r = rules[name] ? rules[name](f.value) : true;
  const err = f.closest('.field').querySelector('.err');
  err.textContent = r === true ? '' : r;
  f.classList.toggle('invalid', r !== true);
  f.setAttribute('aria-invalid', r !== true);
  return r === true;
}
Object.keys(rules).forEach((n) => form[n].addEventListener('blur', () => form[n].value && check(n)));
Object.keys(rules).forEach((n) => form[n].addEventListener('input', () => form[n].classList.contains('invalid') && check(n)));
form.phone.addEventListener('input', () => { form.phone.value = form.phone.value.replace(/[^\d+ ]/g, ''); });
form.pincode.addEventListener('input', () => { form.pincode.value = form.pincode.value.replace(/\D/g, '').slice(0, 6); });

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const bad = Object.keys(rules).filter((n) => !check(n));
  if (bad.length) { form[bad[0]].focus(); toast('Please fix the highlighted fields'); return; }
  if (!items.length) { location.href = 'cart.html'; return; }

  btn.disabled = true;
  const t = totals(items);
  const customer = {
    name: form.name.value.trim(),
    phone: cleanPhone(form.phone.value),
    address: form.address.value.trim(),
    landmark: form.landmark.value.trim(),
    city: form.city.value.trim(),
    pincode: form.pincode.value.trim(),
  };
  LS.set('ag_customer', customer);
  try {
    const order = await placeOrder({
      customer,
      items: items.map(({ id, name, price, size, color, qty, image }) => ({ id, name, price, size, color, qty, image })),
      subtotal: t.subtotal, delivery: t.delivery, total: t.total,
      payment: form.payment.value,
      note: form.note.value.trim(),
    });
    cart.clear();
    // Saving is quick, so we are still inside the tap and the browser allows opening WhatsApp.
    // If it gets blocked (e.g. Instagram's in-app browser), the success page opens it instead.
    const win = window.open(shopWhatsAppUrl(order), '_blank');
    location.href = `success.html?id=${encodeURIComponent(order.id)}${win ? '' : '&open=1'}`;
  } catch (err) {
    console.error(err);
    btn.disabled = false;
    toast('Could not place order. Please try again or WhatsApp us.');
  }
});
$$('input[name=payment]').forEach((r) => r.addEventListener('change', renderSummary));
