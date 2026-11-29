// ─────────────────────────────────────────────────────────────
//  Send an automatic order confirmation to the CUSTOMER's WhatsApp
//  through a WhatsApp Business API provider. Pick one with the
//  WHATSAPP_PROVIDER env var: "interakt" | "aisensy" | "wati".
//
//  1. Create & get approved a template (Utility category), e.g. "order_confirmation":
//     Hi {{1}}, thank you for shopping at Akash Garments! 🛍️
//     Your order {{2}} of ₹{{3}} ({{4}}) is received. We will confirm it shortly.
//  2. Add env vars in Vercel/Netlify (never in the website code):
//     WHATSAPP_PROVIDER, WHATSAPP_TEMPLATE (default "order_confirmation") and
//       interakt: INTERAKT_API_KEY
//       aisensy:  AISENSY_API_KEY, AISENSY_CAMPAIGN (API campaign name)
//       wati:     WATI_API_ENDPOINT (e.g. https://live-mt-server.wati.io/12345), WATI_TOKEN
//  3. Set CONFIG.customerNotify.enabled = true in js/config.js
//  Check each provider's latest API docs; field names occasionally change.
// ─────────────────────────────────────────────────────────────

function validate(b) {
  const phone = String(b.phone || '').replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(phone)) throw new Error('invalid phone');
  if (!/^AG-[\w-]{3,20}$/.test(String(b.orderId || ''))) throw new Error('invalid order id');
  const clip = (s, n) => String(s ?? '').slice(0, n);
  return { phone, orderId: b.orderId, name: clip(b.name, 40) || 'Customer', total: clip(b.total, 10), payment: clip(b.payment, 10) };
}

async function send(body) {
  const o = validate(body);
  const env = process.env;
  const template = env.WHATSAPP_TEMPLATE || 'order_confirmation';
  const params = [o.name, o.orderId, String(o.total), o.payment];
  let res;
  switch ((env.WHATSAPP_PROVIDER || '').toLowerCase()) {
    case 'interakt':
      res = await fetch('https://api.interakt.ai/v1/public/message/', {
        method: 'POST',
        headers: { Authorization: `Basic ${env.INTERAKT_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ countryCode: '+91', phoneNumber: o.phone, callbackData: o.orderId, type: 'Template',
          template: { name: template, languageCode: 'en', bodyValues: params } }),
      });
      break;
    case 'aisensy':
      res = await fetch('https://backend.aisensy.com/campaign/t1/api/v2', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: env.AISENSY_API_KEY, campaignName: env.AISENSY_CAMPAIGN || template,
          destination: `91${o.phone}`, userName: o.name, templateParams: params }),
      });
      break;
    case 'wati': {
      const token = String(env.WATI_TOKEN || '').replace(/^Bearer\s+/i, '');
      res = await fetch(`${env.WATI_API_ENDPOINT}/api/v1/sendTemplateMessage?whatsappNumber=91${o.phone}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ template_name: template, broadcast_name: `order_${o.orderId}`,
          parameters: params.map((value, i) => ({ name: String(i + 1), value })) }),
      });
      break;
    }
    default:
      return { ok: false, skipped: true, reason: 'WHATSAPP_PROVIDER not set' };
  }
  const text = await res.text();
  return { ok: res.ok, status: res.status, provider: env.WHATSAPP_PROVIDER, response: text.slice(0, 500) };
}

module.exports = { send };
