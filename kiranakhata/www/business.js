/* KiranaKhata business side: first-time shop setup, the hisaab (reports) screen, plans with a
 * 7-day trial, Razorpay payment, and what each plan unlocks. Loaded after app.js and cloud.js. */
'use strict';

/* ------------------------------------------------------------------ plans */
const PLANS = {
  trial: { name: 'Free trial', items: Infinity, phones: 3, pro: true },
  starter: { name: 'Starter', price: 499, items: 500, phones: 1, pro: false },
  pro: { name: 'Pro', price: 999, items: Infinity, phones: 3, pro: true },
  expired: { name: 'Plan khatam', items: Infinity, phones: 1, pro: false },
};
const PLAN_FEATURES = {
  starter: ['Bill, stock aur udhar khata', 'Barcode scan, WhatsApp bill, UPI QR', 'Cloud backup, 1 phone', '500 item tak', 'Aaj aur is mahine ki bikri'],
  pro: ['Starter ka sab kuch', 'Unlimited item, 3 phone ek saath', 'Munafa report (kharid rate se)', 'Sabse zyada bikne wala maal', 'Udhar ki WhatsApp pe yaad', 'Bills ki Excel (CSV) file'],
};
const DAY = 864e5;
const serverNow = () => Date.now() + ((state.plan && state.plan.offset) || 0);

function currentPlan() {
  const P = state.plan;
  if (!P) return 'trial'; // never fetched yet (first moments, or offline): don't block the shop
  const now = serverNow();
  if ((P.paid_plan === 'starter' || P.paid_plan === 'pro') && P.plan_until && Date.parse(P.plan_until) > now) return P.paid_plan;
  if (P.trial_ends_at && Date.parse(P.trial_ends_at) > now) return 'trial';
  return 'expired';
}
const daysLeft = (iso) => Math.max(0, Math.ceil((Date.parse(iso) - serverNow()) / DAY));
const isPro = () => PLANS[currentPlan()].pro;

function planSheet(msg) {
  const p = currentPlan();
  openSheet('Plan', `
    <p class="text-base">${msg}</p>
    <p class="text-sm text-ink-2 -mt-2">Abhi: <b class="text-ink">${PLANS[p].name}</b></p>
    <a href="#/plans" data-act="go" data-to="#/plans" class="btn-pen">Plan dekho</a>
    <button type="button" data-act="sheet-close" class="btn-text justify-center">Baad me</button>`);
}

// Bills and new stock need a live plan; looking at old data, backup and paying always work.
function needActive() {
  if (currentPlan() !== 'expired') return true;
  planSheet('Aapka plan khatam ho gaya hai. Naya bill ya naya maal jodne ke liye plan lo. Purana data dekh sakte ho.');
  return false;
}
function canAddItems(n = 1) {
  if (!needActive()) return false;
  const lim = PLANS[currentPlan()].items;
  if (state.products.length + n > lim) { planSheet(`Starter plan me ${lim} item tak jod sakte ho. Zyada item ke liye Pro lo.`); return false; }
  return true;
}
function needPro(what) {
  if (isPro()) return true;
  planSheet(`${what} Pro plan me milta hai.`);
  return false;
}

function planBanner() {
  const p = currentPlan(), P = state.plan || {};
  if (p === 'expired') {
    return `<a href="#/plans" class="block rounded-md bg-red text-white px-3 py-2.5 flex items-center justify-between gap-2">
      <span><span class="block font-semibold">Plan khatam ho gaya</span><span class="block text-xs opacity-90">Naye bill ke liye plan lo. Data safe hai.</span></span>${icon('chevron_right', 'text-[20px]')}</a>`;
  }
  if (p === 'trial' && P.trial_ends_at) {
    const d = daysLeft(P.trial_ends_at);
    return `<a href="#/plans" class="block rounded-md bg-pen-soft text-pen px-3 py-2.5 flex items-center justify-between gap-2">
      <span><span class="block font-semibold">Free trial: ${d ? `${d} din baaki` : 'aaj aakhri din'}</span><span class="block text-xs">Sab features chalu hain. Uske baad ₹499 se plan.</span></span>
      <span class="text-sm font-semibold shrink-0">Plan dekho</span></a>`;
  }
  if ((p === 'starter' || p === 'pro') && P.plan_until && daysLeft(P.plan_until) <= 3) {
    return `<a href="#/plans" class="block rounded-md bg-amber-soft text-amber px-3 py-2.5 flex items-center justify-between gap-2">
      <span class="font-semibold">${PLANS[p].name} plan ${daysLeft(P.plan_until)} din me khatam</span><span class="text-sm font-semibold">Renew karo</span></a>`;
  }
  return '';
}

/* ------------------------------------------------------------- setup wizard */
const SHOP_TYPES = ['Kirana / General store', 'Supermarket / Mart', 'Dairy aur bakery', 'Medical store', 'Paan / chhoti dukaan', 'Doosri'];
// Rates are common MRPs as a starting point; the owner changes them to his own.
const COMMON_ITEMS = [
  ['Atta & Dal', [['Aashirvaad Atta 5kg', 285, 'pack'], ['Aashirvaad Atta 10kg', 540, 'pack'], ['Toor Dal 1kg', 160, 'kg'], ['Moong Dal 1kg', 140, 'kg'], ['Chana Dal 1kg', 100, 'kg'], ['Masoor Dal 1kg', 110, 'kg'], ['Basmati Chawal 1kg', 120, 'kg'], ['Chawal (Sona Masoori) 1kg', 60, 'kg'], ['Besan 500g', 60, 'pack'], ['Sooji 500g', 35, 'pack'], ['Cheeni 1kg', 48, 'kg'], ['Poha 500g', 40, 'pack']]],
  ['Oil & Dairy', [['Fortune Sunflower Oil 1L', 155, 'pouch'], ['Sarson Tel 1L', 175, 'bottle'], ['Amul Taaza Milk 500ml', 28, 'pouch'], ['Amul Butter 100g', 60, 'pack'], ['Amul Ghee 1L', 650, 'pack'], ['Dahi 400g', 35, 'pack'], ['Paneer 200g', 90, 'pack']]],
  ['Masale', [['Tata Salt 1kg', 28, 'pack'], ['Everest Haldi 100g', 38, 'pack'], ['Everest Mirch 100g', 45, 'pack'], ['MDH Garam Masala 100g', 92, 'pack'], ['Jeera 100g', 60, 'pack'], ['Rai 100g', 20, 'pack']]],
  ['Beverages', [['Tata Tea Gold 250g', 160, 'pack'], ['Red Label Chai 250g', 145, 'pack'], ['Nescafe Classic 50g', 190, 'pack'], ['Bournvita 500g', 250, 'pack'], ['Thums Up 750ml', 40, 'bottle'], ['Bisleri 1L', 20, 'bottle']]],
  ['Biscuits & Snacks', [['Parle-G 250g', 25, 'pack'], ['Good Day 100g', 20, 'pack'], ['Maggi Noodles 70g', 14, 'pack'], ['Lays 50g', 20, 'pack'], ['Haldiram Bhujia 200g', 55, 'pack'], ['Kurkure 75g', 20, 'pack']]],
  ['Household', [['Surf Excel Easy Wash 1kg', 140, 'pack'], ['Rin Bar 250g', 30, 'piece'], ['Vim Bar 300g', 30, 'piece'], ['Lifebuoy Sabun 100g', 38, 'piece'], ['Colgate 200g', 115, 'piece'], ['Clinic Plus Shampoo Sachet', 2, 'piece'], ['Harpic 500ml', 105, 'bottle'], ['Agarbatti', 30, 'pack'], ['Machis', 2, 'piece']]],
];

const isPlaceholderName = (n) => !n || n === 'My Kirana Store' || n === 'Gupta Kirana Store';

function viewSetup() {
  const step = ui.setupStep || 1;
  const bar = `<div class="flex items-center gap-2 text-xs text-ink-2"><span class="font-semibold text-ink">Step ${step} / 2</span>
    <span class="flex-1 h-1 rounded-full bg-line overflow-hidden"><span class="block h-full bg-pen" style="width:${step * 50}%"></span></span></div>`;
  return step === 1 ? setupShopHtml(bar) : setupStockHtml(bar);
}

function setupShopHtml(bar) {
  const s = state.shop;
  const loc = s.lat != null ? `<span class="text-green font-semibold">Location mil gayi</span>` : 'Map pe dukaan dikhane ke liye (zaroori nahi)';
  return `
    <div class="pt-2">${bar}
      <h1 class="text-h1 mt-4">Dukaan ki jaankari</h1>
      <p class="text-sm text-ink-2">Ye bill pe chhapega aur grahak ko dikhega.</p>
    </div>
    <form data-form="setup-shop" class="flex flex-col gap-3 -mt-2">
      ${field('Dukaan ka naam *', 'name', isPlaceholderName(s.name) ? '' : s.name, 'required maxlength="60" placeholder="jaise Sharma General Store" autofocus')}
      ${field('Aapka naam *', 'ownerName', s.ownerName, 'required maxlength="50" placeholder="Malik ka naam" autocomplete="name"')}
      <label class="flex flex-col gap-1"><span class="lbl">Dukaan kis cheez ki hai</span>
        <select name="shopType" class="field">${SHOP_TYPES.map((t) => `<option ${t === (s.shopType || SHOP_TYPES[0]) ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
      <div class="grid grid-cols-2 gap-3">
        ${field('Shehar *', 'city', s.city, 'required maxlength="40" placeholder="jaise Indore" autocomplete="address-level2"')}
        ${field('Pincode', 'pincode', s.pincode, 'inputmode="numeric" maxlength="6" pattern="[0-9]{6}" placeholder="6 ank" autocomplete="postal-code"')}
      </div>
      ${field('Area / mohalla / bazaar *', 'area', s.area, 'required maxlength="60" placeholder="jaise Rajwada, Sarafa Bazaar"')}
      ${field('Pura pata (dukaan no., gali)', 'address', s.address, 'maxlength="120" placeholder="jaise Shop 4, Gandhi Chowk" autocomplete="street-address"')}
      <button type="button" data-act="locate" class="block-card px-3 min-h-[48px] flex items-center gap-2 text-left">${icon('my_location', 'text-[20px] text-pen')}<span class="text-sm" id="loc-line">${loc}</span></button>
      ${field('UPI ID (grahak se QR pe paisa lene ke liye)', 'upi', s.upi, 'placeholder="jaise 98xxxxxx@ybl" autocapitalize="off" autocomplete="off"')}
      <button type="submit" class="btn-pen mt-1">Aage: maal jodo</button>
    </form>`;
}

function setupStockHtml(bar) {
  const q = (ui.setupQuery || '').toLowerCase();
  const have = new Set(state.products.map((p) => p.name.toLowerCase()));
  const groups = COMMON_ITEMS.map(([cat, items]) => {
    const rows = items.filter(([n]) => !have.has(n.toLowerCase()) && (!q || n.toLowerCase().includes(q))).map(([n, mrp, unit]) => `
      <div class="px-3 py-2 flex items-center gap-2" data-row>
        <span class="min-w-0 flex-1"><span class="block text-[15px] font-medium leading-snug">${esc(n)}</span><span class="block text-xs text-ink-2">${esc(unit)}</span></span>
        <label class="w-[74px] shrink-0"><span class="sr-only">${esc(n)} rate</span>
          <span class="flex items-center gap-0.5 rounded border border-line bg-paper px-1.5 h-10"><span class="text-xs text-ink-2">₹</span><input data-rate data-name="${esc(n)}" data-cat="${esc(cat)}" data-unit="${esc(unit)}" type="number" inputmode="decimal" min="0" step="0.01" value="${mrp}" class="w-full bg-transparent border-none p-0 text-sm tabular-nums focus:ring-0"></span></label>
        <label class="w-[64px] shrink-0"><span class="sr-only">${esc(n)} kitna hai</span>
          <input data-qty type="number" inputmode="decimal" min="0" step="any" placeholder="kitna" class="w-full h-10 rounded border border-line bg-card px-1.5 text-sm text-center tabular-nums focus:border-pen focus:ring-0 placeholder:text-ink-2/50"></label>
      </div>`).join('');
    return rows ? `<div><h3 class="text-sm font-semibold text-ink-2 mb-1 mt-3">${esc(cat)}</h3><div class="block-card divide-y divide-line overflow-hidden">${rows}</div></div>` : '';
  }).join('');
  const n = state.products.length;
  return `
    <div class="pt-2">${bar}
      <h1 class="text-h1 mt-4">Dukaan me kya kya hai?</h1>
      <p class="text-sm text-ink-2">Jo maal hai uski ginti likho. Rate apne hisaab se badal lo. Baaki baad me bhi jod sakte ho.</p>
      ${n ? `<p class="text-sm text-green font-semibold mt-1">${pl(n, 'item')} jud chuke hain</p>` : ''}
    </div>
    <div class="grid grid-cols-2 gap-2 -mt-2">
      <button type="button" data-act="setup-scan" class="btn-line">${icon('barcode_scanner', 'text-[20px]')}Scan karke</button>
      <button type="button" data-act="add-product" class="btn-line">${icon('edit', 'text-[20px]')}Apna item likho</button>
    </div>
    <form data-form="setup-stock" class="flex flex-col -mt-3 pb-24">
      <div class="field flex items-center gap-2 mt-3">${icon('search', 'text-[20px] text-ink-2')}
        <input data-input="setup-search" type="search" value="${esc(ui.setupQuery || '')}" placeholder="Saamaan dhoondho…" aria-label="Saamaan dhoondho" class="w-full bg-transparent border-none p-0 focus:ring-0 placeholder:text-ink-2/60"></div>
      <div id="setup-list">${groups || emptyNote('Sab jud gaya', 'Upar se apna item likh ke jodo.')}</div>
      <div class="fixed bottom-0 left-0 right-0 max-w-[430px] mx-auto z-30 bg-paper border-t border-line px-page-margin pt-2 grid grid-cols-[auto_1fr] gap-2" style="padding-bottom:max(10px, env(safe-area-inset-bottom))">
        <button type="button" data-act="setup-done" class="btn-line">${n ? 'Ho gaya' : 'Baad me'}</button>
        <button type="submit" class="btn-pen" id="setup-save">Ginti wale item jodo</button>
      </div>
    </form>`;
}

function finishSetup() {
  state.shop.onboarded = true; save();
  ui.setupStep = 1;
  go('#/home');
  setTimeout(() => toast(`Dukaan taiyaar! ${PLANS[currentPlan()].name} chalu hai.`, 3000), 300);
}

/* ---------------------------------------------------------------- hisaab */
const PERIODS = [['today', 'Aaj'], ['7d', '7 din'], ['month', 'Is mahina'], ['last', 'Pichhla mahina']];
function periodRange(k) {
  const d = new Date(); d.setHours(0, 0, 0, 0);
  const start = d.getTime();
  if (k === 'today') return [start, start + DAY];
  if (k === '7d') return [start - 6 * DAY, start + DAY];
  const m0 = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  if (k === 'month') return [m0, start + DAY];
  return [new Date(d.getFullYear(), d.getMonth() - 1, 1).getTime(), m0];
}

function billProfit(b) {
  let p = 0, known = true;
  for (const i of b.items) { if (i.cost == null || i.cost === '') { known = false; continue; } p += (i.price - i.cost) * i.qty; }
  return { profit: p - (b.discount || 0), known };
}

function udharLedger() {
  const m = new Map();
  for (const b of activeBills()) {
    if (b.mode !== 'Udhar' || b.paid) continue;
    const name = b.customer?.name || 'Bina naam';
    const k = name.toLowerCase();
    const e = m.get(k) || { name, phone: '', due: 0, bills: 0, oldest: b.ts };
    e.due += b.total; e.bills += 1; e.oldest = Math.min(e.oldest, b.ts);
    if (b.customer?.phone) e.phone = b.customer.phone;
    m.set(k, e);
  }
  return [...m.values()].sort((a, b) => b.due - a.due);
}

function shopTotals() {
  const bills = activeBills();
  const [m0, m1] = periodRange('month');
  const month = bills.filter((b) => b.ts >= m0 && b.ts < m1);
  const led = udharLedger();
  return {
    monthSale: month.reduce((s, b) => s + b.total, 0), monthBills: month.length,
    udhar: led.reduce((s, e) => s + e.due, 0), debtors: led.length,
    stockValue: state.products.reduce((s, p) => s + Math.max(0, p.stock) * p.price, 0),
    stockCost: state.products.reduce((s, p) => s + Math.max(0, p.stock) * (p.cost == null ? 0 : p.cost), 0),
    lowN: state.products.filter((p) => stockStatus(p) !== 'ok').length,
    outN: state.products.filter((p) => p.stock <= 0).length,
  };
}

function hisaabGrid() {
  const t = shopTotals();
  const cell = (href, label, value, sub, cls = '') => `<a href="${href}" class="px-3 py-2.5 flex flex-col active:bg-paper">
      <span class="text-xs text-ink-2">${label}</span><span class="text-[19px] font-bold tabular-nums leading-tight ${cls}">${value}</span><span class="text-xs text-ink-2 tabular-nums">${sub}</span></a>`;
  return `<section aria-label="Dukaan ka hisaab">
    ${sectionHead('Dukaan ka hisaab', '#/reports', 'Poora hisaab')}
    <div class="block-card grid grid-cols-2 divide-x divide-line overflow-hidden">
      <div class="divide-y divide-line flex flex-col">
        ${cell('#/reports', 'Is mahine ki bikri', rs(t.monthSale), pl(t.monthBills, 'bill'))}
        ${cell('#/inventory', 'Stock balance', rs(t.stockValue), `${pl(state.products.length, 'item')} · bechne ke rate se`)}
      </div>
      <div class="divide-y divide-line flex flex-col">
        ${cell('#/reports?f=udhar', 'Udhar baaki', rs(t.udhar), t.debtors ? `${t.debtors} grahak se lena` : 'Kisi ka baaki nahi', t.udhar ? 'text-red' : '')}
        ${cell('#/inventory?f=low', 'Kam / khatam maal', `${t.lowN}`, t.outN ? `${t.outN} bilkul khatam` : 'item', t.lowN ? 'text-amber' : '')}
      </div>
    </div></section>`;
}

function viewReports() {
  if (ui.query.f === 'udhar') { ui.query.f = null; setTimeout(() => document.getElementById('udhar-khata')?.scrollIntoView(), 50); }
  const k = ui.period || 'today';
  const [a, z] = periodRange(k);
  const bills = activeBills().filter((b) => b.ts >= a && b.ts < z);
  const total = bills.reduce((s, b) => s + b.total, 0);
  const by = (m) => bills.filter((b) => b.mode === m).reduce((s, b) => s + b.total, 0);
  const back = activeBills().filter((b) => b.mode === 'Udhar' && b.paid && b.paidTs >= a && b.paidTs < z).reduce((s, b) => s + b.total, 0);
  const pro = isPro();
  const line = (label, value, cls = '') => `<div class="px-3 py-2.5 flex items-center justify-between gap-3"><span class="text-ink-2">${label}</span><span class="font-semibold tabular-nums ${cls}">${value}</span></div>`;
  const locked = (label) => `<button type="button" data-act="go" data-to="#/plans" class="w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left"><span class="text-ink-2">${label}</span><span class="inline-flex items-center gap-1 text-sm font-semibold text-pen">${icon('lock', 'text-[16px]')}Pro</span></button>`;

  // Profit (Pro)
  let profitHtml;
  if (!pro) profitHtml = locked('Munafa');
  else {
    let p = 0, unknown = 0;
    bills.forEach((b) => { const r = billProfit(b); p += r.profit; if (!r.known) unknown++; });
    profitHtml = line('Munafa', rs(p), p >= 0 ? 'text-green' : 'text-red')
      + (unknown ? `<p class="px-3 pb-2.5 -mt-1 text-xs text-ink-2">${pl(unknown, 'bill')} me kuch maal ka kharid rate nahi tha. Item me "Kharid rate" daaloge to munafa pura dikhega.</p>` : '');
  }

  // Daily bars for longer periods
  let bars = '';
  if (k !== 'today') {
    const days = Math.round((z - a) / DAY);
    const vals = Array.from({ length: days }, (_, i) => bills.filter((b) => b.ts >= a + i * DAY && b.ts < a + (i + 1) * DAY).reduce((s, b) => s + b.total, 0));
    const max = Math.max(1, ...vals);
    bars = `<div class="block-card px-3 pt-3 pb-2">
      <div class="flex items-end gap-[3px] h-24" role="img" aria-label="Roz ki bikri">${vals.map((v, i) => `<span title="${dateStr(a + i * DAY)}: ${rs(v)}" class="flex-1 rounded-t-sm ${v ? 'bg-pen' : 'bg-line'}" style="height:${Math.max(3, (v / max) * 100)}%"></span>`).join('')}</div>
      <div class="flex justify-between text-[11px] text-ink-2 mt-1 tabular-nums"><span>${dateStr(a).replace(/ \d{4}$/, '')}</span><span>Sabse zyada ${rs(max)}</span><span>${dateStr(z - DAY).replace(/ \d{4}$/, '')}</span></div></div>`;
  }

  // Top items (Pro)
  let topHtml;
  if (!pro) topHtml = `<div class="block-card overflow-hidden">${locked('Sabse zyada bikne wala maal')}</div>`;
  else {
    const m = new Map();
    bills.forEach((b) => b.items.forEach((i) => { const e = m.get(i.name) || { name: i.name, qty: 0, amt: 0 }; e.qty += i.qty; e.amt += i.qty * i.price; m.set(i.name, e); }));
    const top = [...m.values()].sort((x, y) => y.amt - x.amt).slice(0, 5);
    topHtml = top.length ? `<div class="block-card divide-y divide-line overflow-hidden">${top.map((e, i) => `<div class="px-3 py-2.5 flex items-center justify-between gap-3">
      <span class="min-w-0"><span class="text-ink-2 tabular-nums mr-1.5">${i + 1}.</span><span class="font-medium">${esc(e.name)}</span><span class="block text-xs text-ink-2 tabular-nums pl-5">${nf.format(e.qty)} bike</span></span>
      <span class="font-semibold tabular-nums">${rs(e.amt)}</span></div>`).join('')}</div>` : '<p class="text-sm text-ink-2">Is samay me kuch nahi bika.</p>';
  }

  const led = udharLedger();
  const ledHtml = led.length ? `<div class="block-card divide-y divide-line overflow-hidden">${led.map((e) => `
    <div class="px-3 py-2.5 flex items-center justify-between gap-3">
      <a href="#/bills?f=udhar" class="min-w-0"><span class="block font-medium truncate">${esc(e.name)}</span>
        <span class="block text-xs text-ink-2 tabular-nums">${pl(e.bills, 'bill')} · ${Math.max(0, Math.floor((Date.now() - e.oldest) / DAY))} din se</span></a>
      <span class="flex items-center gap-2 shrink-0"><span class="font-semibold text-red tabular-nums">${rs(e.due)}</span>
        <button type="button" data-act="remind-udhar" data-name="${esc(e.name)}" class="h-9 px-2 rounded-sm border border-line text-sm font-semibold ${pro ? 'text-green' : 'text-ink-2'}" aria-label="${esc(e.name)} ko yaad dilao">${pro ? 'Yaad dilao' : icon('lock', 'text-[16px]')}</button></span>
    </div>`).join('')}</div>` : '<p class="text-sm text-ink-2">Kisi ka udhar baaki nahi hai.</p>';

  const t = shopTotals();
  return `
    <div class="flex items-center gap-4 overflow-x-auto no-scrollbar border-b border-line -mx-page-margin px-page-margin">${PERIODS.map(([v, l]) => chip(l, k === v, 'report-period', v)).join('')}</div>

    <section class="margin-rule pl-3.5 -mt-2">
      <p class="text-sm text-ink-2">${PERIODS.find(([v]) => v === k)[1]} ki bikri</p>
      <p class="text-amount-xl tabular-nums">${rs(total)}</p>
      <p class="text-sm text-ink-2 tabular-nums">${pl(bills.length, 'bill')}${bills.length ? ` · ek bill aam taur pe ${rs(Math.round(total / bills.length))}` : ''}</p>
    </section>

    <section class="block-card divide-y divide-line overflow-hidden -mt-2">
      ${line('UPI se aaya', rs(by('UPI')))}
      ${line('Nakad aaya', rs(by('Cash')))}
      ${line('Udhar diya', rs(by('Udhar')), by('Udhar') ? 'text-red' : '')}
      ${line('Purana udhar wapas mila', rs(back), back ? 'text-green' : '')}
      ${profitHtml}
    </section>
    ${bars}

    <section>${sectionHead('Sabse zyada bikne wala maal')}${topHtml}</section>

    <section id="udhar-khata">${sectionHead(`Udhar khata <span class="text-ink-2 font-normal tabular-nums">${rs(t.udhar)}</span>`)}${ledHtml}</section>

    <section>${sectionHead('Stock balance')}
      <div class="block-card divide-y divide-line overflow-hidden">
        ${line('Bechne ke rate se', rs(t.stockValue))}
        ${t.stockCost ? line('Kharid ke rate se', rs(t.stockCost)) : ''}
        ${line('Kam stock wale item', String(t.lowN), t.lowN ? 'text-amber' : '')}
        ${line('Bilkul khatam', String(t.outN), t.outN ? 'text-red' : '')}
      </div></section>

    <button type="button" data-act="export-csv" class="btn-line">${icon(pro ? 'download' : 'lock', 'text-[19px]')}${PERIODS.find(([v]) => v === k)[1]} ke bills ki Excel file</button>`;
}

/* ------------------------------------------------------------------ plans */
function viewPlans() {
  const p = currentPlan(), P = state.plan || {};
  let status;
  if (p === 'trial') status = `Free trial chal raha hai: <b>${daysLeft(P.trial_ends_at || new Date(serverNow() + 7 * DAY).toISOString())} din baaki</b>. Trial me Pro ke sab features milte hain.`;
  else if (p === 'expired') status = '<b class="text-red">Plan khatam ho gaya.</b> Data safe hai; naye bill ke liye plan lo.';
  else status = `<b>${PLANS[p].name}</b> chalu hai, ${dateStr(Date.parse(P.plan_until))} tak (${daysLeft(P.plan_until)} din).`;
  const card = (k) => {
    const on = p === k;
    return `<section class="block-card p-4 flex flex-col gap-3 ${k === 'pro' ? 'border-pen border-2' : ''}">
      <div class="flex items-baseline justify-between">
        <h2 class="text-h1">${PLANS[k].name}${k === 'pro' ? ' <span class="text-xs font-semibold text-pen align-middle">Sabse zyada liya jaata</span>' : ''}</h2>
        <p class="tabular-nums"><span class="text-amount-lg">₹${PLANS[k].price}</span><span class="text-sm text-ink-2">/mahina</span></p>
      </div>
      <ul class="flex flex-col gap-1.5 text-[15px]">${PLAN_FEATURES[k].map((f) => `<li class="flex gap-2">${icon('check', 'text-[18px] text-green mt-0.5')}<span>${f}</span></li>`).join('')}</ul>
      <button type="button" data-act="buy-plan" data-v="${k}" class="${k === 'pro' ? 'btn-pen' : 'btn-line'}">${on ? `${PLANS[k].name} 30 din aur badhao` : `${PLANS[k].name} lo · ₹${PLANS[k].price}`}</button>
    </section>`;
  };
  return `
    <div><h1 class="text-h1">Plan</h1><p class="text-sm text-ink-2 mt-1">${status}</p></div>
    ${card('starter')}
    ${card('pro')}
    <p class="text-sm text-ink-2 -mt-2">Payment Razorpay se hota hai: UPI, card ya netbanking. Har plan 30 din ka hai, apne aap nahi katta. Khatam hone se pehle app yaad dilayega.</p>
    <div id="pay-history"></div>
    <button type="button" data-act="refresh-plan" class="btn-text justify-center">Paisa kat gaya par plan nahi dikha? Yahan dabao</button>`;
}

async function loadPayHistory() {
  const box = document.getElementById('pay-history');
  if (!box || !cloud.sb || !navigator.onLine) return;
  const { data } = await cloud.sb.from('payments').select('plan,amount,status,paid_at,period_end').eq('status', 'paid').order('paid_at', { ascending: false }).limit(6);
  if (!data || !data.length || !document.getElementById('pay-history')) return;
  box.innerHTML = `${sectionHead('Pichhle payment')}<div class="block-card divide-y divide-line overflow-hidden">${data.map((r) => `
    <div class="px-3 py-2.5 flex items-center justify-between text-sm"><span>${PLANS[r.plan]?.name || r.plan} · ${dateStr(Date.parse(r.paid_at))}</span><span class="font-semibold tabular-nums">${rs(r.amount / 100)}</span></div>`).join('')}</div>`;
}

function viewBlocked() {
  const b = cloud.blocked || {};
  return `
    <div class="pt-6">
      <h1 class="text-h1">Ye account doosre phone pe chal raha hai</h1>
      <p class="text-sm text-ink-2 mt-1">${PLANS[b.plan]?.name || 'Aapka'} plan me ek saath ${pl(b.limit || 1, 'phone')} chal sakta hai. Kisi aur phone pe isi number se login hua hai.</p>
    </div>
    <button type="button" data-act="claim-device" class="btn-pen">Is phone pe chalao</button>
    <p class="text-xs text-ink-2 -mt-3">Isse doosra phone band ho jayega. Data dono jagah ka cloud me safe hai.</p>
    ${b.plan !== 'pro' ? `<a href="#/plans" class="btn-line">Pro lo: 3 phone ek saath</a>` : ''}
    <button type="button" data-act="logout" class="btn-text justify-center">Logout</button>`;
}

/* ---------------------------------------------------------------- payment */
function loadScript(src) {
  return new Promise((res, rej) => {
    if (document.querySelector(`script[src="${src}"]`)) return res();
    const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
}

async function billingCall(body) {
  const { data } = await cloud.sb.auth.getSession();
  const res = await fetch(`${SUPABASE_URL}/functions/v1/billing`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY, Authorization: `Bearer ${data.session?.access_token || ''}` },
    body: JSON.stringify(body),
  });
  return { status: res.status, j: await res.json().catch(() => ({})) };
}

async function buyPlan(plan) {
  if (!navigator.onLine) return toast('Payment ke liye internet chahiye');
  toast('Payment khul raha hai…', 4000);
  try {
    const { status, j } = await billingCall({ action: 'order', plan });
    if (status === 503) return planSheet('Online payment abhi chalu nahi hua hai. App ke admin se baat karke plan chalu karwao.');
    if (!j.order_id) throw new Error('order');
    await loadScript('https://checkout.razorpay.com/v1/checkout.js');
    const rz = new window.Razorpay({
      key: j.key_id, order_id: j.order_id, amount: j.amount, currency: j.currency,
      name: 'KiranaKhata', description: j.description,
      prefill: { contact: (j.phone || '').replace(/\D/g, '').slice(-10), name: state.shop.ownerName || '' },
      notes: { shop: j.shop }, theme: { color: '#1F3A68' },
      handler: async (r) => {
        toast('Payment check ho raha hai…', 5000);
        const v = await billingCall({ action: 'verify', order_id: r.razorpay_order_id, payment_id: r.razorpay_payment_id, signature: r.razorpay_signature });
        await refreshPlan();
        if (v.status === 200) { toast(`${PLANS[plan].name} chalu ho gaya! Dhanyavaad.`, 3500); refresh(true); }
        else toast('Payment mila par check nahi ho paya. Thodi der me "Paisa kat gaya…" dabao.', 5000);
      },
    });
    rz.on('payment.failed', () => toast('Payment nahi hua. Dobara try karo.', 3500));
    rz.open();
  } catch (e) {
    toast(/fetch|network|load/i.test(String(e && e.message)) ? 'Internet nahi hai' : 'Payment shuru nahi ho paya. Dobara try karo.', 3500);
  }
}

/* --------------------------------------------------------- actions, forms */
const gate = (name, check) => { const orig = actions[name]; actions[name] = (el, e) => { if (check(el)) return orig(el, e); }; };
gate('bill-save', () => needActive());
gate('bill-generate', () => needActive());
gate('scan-commit', () => needActive());
gate('add-product', () => canAddItems(1));

const origProductForm = forms.product;
forms.product = async (fd, form) => {
  if (!form.dataset.id && !canAddItems(1)) return;
  await origProductForm(fd, form);
};
function planLine() {
  const p = currentPlan(), P = state.plan || {};
  if (p === 'trial') return P.trial_ends_at ? `Trial ${daysLeft(P.trial_ends_at)} din baaki` : 'Trial chal raha hai';
  if (p === 'expired') return 'Khatam ho gaya, naya plan lo';
  return `${dateStr(Date.parse(P.plan_until))} tak`;
}

Object.assign(actions, {
  'setup-scan': () => { state.shop.onboarded = true; save(); go('#/scan?mode=stock'); toast('Har item scan karo, naya ho to naam aur rate daalo'); },
  'setup-done': () => finishSetup(),
  'locate': () => {
    const line = document.getElementById('loc-line');
    if (!navigator.geolocation) { toast('Is phone me location nahi milti'); return; }
    if (line) line.textContent = 'Location dhoondh rahe hain…';
    navigator.geolocation.getCurrentPosition((pos) => {
      state.shop.lat = Math.round(pos.coords.latitude * 1e5) / 1e5; state.shop.lng = Math.round(pos.coords.longitude * 1e5) / 1e5; save();
      const l = document.getElementById('loc-line'); if (l) l.innerHTML = '<span class="text-green font-semibold">Location mil gayi</span>';
    }, () => { const l = document.getElementById('loc-line'); if (l) l.textContent = 'Location nahi mili. Koi baat nahi, ye zaroori nahi.'; }, { enableHighAccuracy: true, timeout: 12000 });
  },
  'report-period': (el) => { ui.period = el.dataset.v; refresh(); },
  'remind-udhar': (el) => {
    if (!needPro('Udhar ki WhatsApp yaad')) return;
    const e = udharLedger().find((x) => x.name === el.dataset.name); if (!e) return;
    const text = `Namaste ${e.name},\n${state.shop.name} me aapka ${rs(e.due)} udhar baaki hai (${pl(e.bills, 'bill')}).\nSuvidha ho to chuka dijiye.${state.shop.upi ? `\nUPI: ${state.shop.upi}` : ''}\nDhanyavaad 🙏`;
    window.open(waUrl(text, e.phone), '_blank');
  },
  'export-csv': () => {
    if (!needPro('Excel file')) return;
    const [a, z] = periodRange(ui.period || 'today');
    const rows = [['Bill', 'Tareekh', 'Samay', 'Grahak', 'Mobile', 'Payment', 'Item', 'Jod', 'Chhoot', 'Kul', 'Udhar baaki']];
    activeBills().filter((b) => b.ts >= a && b.ts < z).sort((x, y) => x.ts - y.ts).forEach((b) => rows.push([
      b.no, new Date(b.ts).toLocaleDateString('en-IN'), timeStr(b.ts), b.customer?.name || '', b.customer?.phone || '', MODE[b.mode] || b.mode,
      unitsOf(b.items), b.subtotal, b.discount || 0, b.total, b.mode === 'Udhar' && !b.paid ? 'Haan' : '']));
    const csv = '﻿' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    link.download = `kiranakhata-bills-${new Date(a).toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link); link.click(); link.remove();
    toast(`${rows.length - 1} bill ki file download ho gayi`);
  },
  'buy-plan': (el) => buyPlan(el.dataset.v),
  'refresh-plan': async () => { await refreshPlan(); toast(`Abhi: ${PLANS[currentPlan()].name}`); refresh(); },
  'claim-device': async () => { await registerDevice(true); if (!cloud.blocked) { toast('Ab ye phone chalu hai'); go('#/home'); } },
});

Object.assign(forms, {
  'setup-shop': (fd) => {
    const s = state.shop;
    const get = (k) => String(fd.get(k) || '').trim();
    if (!get('name') || !get('ownerName') || !get('city') || !get('area')) return toast('Star (*) wali jaankari bharo');
    if (get('pincode') && !/^\d{6}$/.test(get('pincode'))) return toast('Pincode 6 ank ka hota hai');
    Object.assign(s, { name: get('name'), ownerName: get('ownerName'), shopType: get('shopType'), city: get('city'), area: get('area'), pincode: get('pincode'), upi: get('upi') });
    s.address = get('address') || `${get('area')}, ${get('city')}${get('pincode') ? ' ' + get('pincode') : ''}`;
    if (!s.phone) { const ph = String(cloud.user?.user_metadata?.phone || '').replace(/\D/g, '').slice(-10); if (ph) s.phone = ph; }
    save();
    ui.setupStep = 2; refresh(true);
  },
  'setup-stock': () => {
    const T = keepSetupTyped();
    const rows = Object.entries(T).map(([name, t]) => ({ name, ...t, q: num(t.q, 0) })).filter((x) => x.q > 0);
    if (!rows.length) return toast('Kam se kam ek item ki ginti likho, ya "Baad me" dabao');
    if (!canAddItems(rows.length)) return;
    rows.forEach((x) => {
      const price = num(x.rate, 0);
      state.products.push({ id: uid(), name: x.name, category: x.cat, mrp: price, price, cost: null, stock: x.q, unit: x.unit, barcode: '', low: null });
    });
    ui.setupTyped = {}; ui.setupQuery = '';
    save();
    toast(`${pl(rows.length, 'item')} jud gaye`);
    finishSetup();
  },
});
// Counts and rates the owner typed, kept while the list is filtered (hidden rows leave the DOM).
function keepSetupTyped() {
  const T = (ui.setupTyped = ui.setupTyped || {});
  document.querySelectorAll('#setup-list [data-row]').forEach((r) => {
    const i = r.querySelector('[data-rate]');
    T[i.dataset.name] = { q: r.querySelector('[data-qty]').value, rate: i.value, cat: i.dataset.cat, unit: i.dataset.unit };
  });
  return T;
}
inputs['setup-search'] = (el) => {
  const list = document.getElementById('setup-list');
  if (!list) return;
  const T = keepSetupTyped();
  ui.setupQuery = el.value;
  const tmp = document.createElement('div'); tmp.innerHTML = setupStockHtml('');
  list.innerHTML = tmp.querySelector('#setup-list').innerHTML;
  list.querySelectorAll('[data-row]').forEach((r) => { const i = r.querySelector('[data-rate]'), t = T[i.dataset.name]; if (t) { r.querySelector('[data-qty]').value = t.q; i.value = t.rate; } });
};

Object.assign(views, { setup: viewSetup, reports: viewReports, plans: viewPlans, blocked: viewBlocked });

boot();
