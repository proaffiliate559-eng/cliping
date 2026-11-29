// ─────────────────────────────────────────────────────────────
//  Order flow: build order → save (db) → WhatsApp message to shop
//  → optional automatic confirmation to customer (Business API).
// ─────────────────────────────────────────────────────────────
import { CONFIG } from './config.js';
import { db } from './db.js';
import { inr, waLink } from './core.js';

const PAYMENT_LABEL = { cod: 'COD', upi: 'UPI' };

// WhatsApp text sent to the shop owner
export function orderMessage(o) {
  const c = o.customer;
  const lines = [
    '🛍️ New Order – Akash Garments',
    `Order ID: ${o.id}`,
    `Name: ${c.name}`,
    `Phone: ${c.phone}`,
    'Items:',
    ...o.items.map((i, n) => `${n + 1}. ${i.name} – Size ${i.size} – ${i.color} – Qty ${i.qty} – ${inr(i.price * i.qty)}`),
    `Subtotal: ${inr(o.subtotal)}`,
    `Delivery: ${o.delivery ? inr(o.delivery) : 'FREE'}`,
    `Total: ${inr(o.total)}`,
    `Payment: ${PAYMENT_LABEL[o.payment] || o.payment}`,
    `Address: ${c.address}${c.landmark ? ', Landmark: ' + c.landmark : ''}, ${c.city}, Pincode: ${c.pincode}`,
  ];
  if (o.note) lines.push(`Note: ${o.note}`);
  return lines.join('\n');
}

export const shopWhatsAppUrl = (o) => waLink(orderMessage(o));

// UPI deep link (opens GPay / PhonePe / Paytm on Android)
export function upiLink(o) {
  const q = new URLSearchParams({ pa: CONFIG.shop.upiId, pn: CONFIG.shop.name, am: String(o.total), cu: 'INR', tn: `Order ${o.id}` });
  return `upi://pay?${q}`;
}

/**
 * Save the order and return it (with id). Caller opens WhatsApp.
 * @param {{customer:object, items:object[], subtotal:number, delivery:number, total:number, payment:'cod'|'upi', note?:string}} draft
 */
export async function placeOrder(draft) {
  const order = await db.createOrder(draft);
  // keep a copy for the success page (works even when the DB doesn't let customers read orders)
  try { sessionStorage.setItem('ag_last_order', JSON.stringify(order)); } catch {}
  notifyCustomer(order); // fire-and-forget
  return order;
}

/**
 * Automatic order confirmation on the customer's WhatsApp.
 * Disabled until CONFIG.customerNotify.enabled = true and api/notify-order.js
 * is configured with your Interakt / AiSensy / WATI keys (as Vercel env vars).
 */
export async function notifyCustomer(order) {
  if (!CONFIG.customerNotify.enabled) return { skipped: true };
  try {
    const res = await fetch(CONFIG.customerNotify.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: order.id,
        name: order.customer.name,
        phone: order.customer.phone, // 10 digits; server adds 91
        total: order.total,
        payment: PAYMENT_LABEL[order.payment],
        items: order.items.map((i) => `${i.name} (${i.size}, ${i.color}) x${i.qty}`).join(', '),
      }),
      keepalive: true,
    });
    return await res.json();
  } catch (e) {
    console.warn('Customer notification failed', e);
    return { ok: false };
  }
}
