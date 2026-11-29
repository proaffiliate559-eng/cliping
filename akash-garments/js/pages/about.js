import { CONFIG } from '../config.js';
import { $, esc, icon, layout, waLink } from '../core.js';

layout('');
const s = CONFIG.shop;
const card = (href, ic, title, sub, ext) => `<a href="${href}" ${ext ? 'target="_blank" rel="noopener"' : ''} class="flex items-center gap-3 rounded-2xl card p-4">
  <span class="w-12 h-12 rounded-xl bg-brand-50 grid place-items-center shrink-0">${ic}</span>
  <span><span class="block font-semibold">${title}</span><span class="text-sm text-gray-600">${sub}</span></span></a>`;

$('#contact').innerHTML = [
  card(`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.mapQuery)}`, icon.pin('w-6 h-6 text-brand'), 'Shop address · पता', `${esc(s.address)}, ${esc(s.city)}, ${esc(s.state)} – ${esc(s.pincode)}`, true),
  card(`tel:${s.phone.replace(/\s/g, '')}`, icon.phone('w-6 h-6 text-brand'), 'Call us · कॉल करें', esc(s.phone)),
  card(waLink('Hi Akash Garments!'), `<span class="text-[#25D366]">${icon.wa('w-7 h-7')}</span>`, 'WhatsApp', 'Chat with us for orders & sizes', true),
  card(`https://instagram.com/${s.instagram}`, icon.insta('w-6 h-6 text-brand'), 'Instagram', `@${esc(s.instagram)}: new videos daily`, true),
].join('') + `<p class="sm:col-span-2 text-sm text-gray-600">🕙 Shop timings: ${esc(s.hours)}</p>`;

$('#map').src = `https://www.google.com/maps?q=${encodeURIComponent(s.mapQuery)}&output=embed`;
$('#directions').href = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(s.mapQuery)}`;
