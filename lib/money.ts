// All the money rules from the plan in one place.

export const PLATFORM_FEE = 0.15; // 10–20% on campaign budget; 15% default
export const GST_ON_FEE = 0.18; // GST applies on the platform fee
export const HOLD_DAYS = 7; // earnings unlock after hold period
export const MIN_WITHDRAW = 200; // ₹
export const MIN_BUDGET = 5000; // ₹
export const MIN_RATE = 10; // ₹ per 1K
export const PAYOUT_GATEWAY_FEE = 0; // gateway charges are baked into the platform fee

export function inr(n: number, opts: { decimals?: boolean } = {}) {
  return (
    "₹" +
    n.toLocaleString("en-IN", {
      maximumFractionDigits: opts.decimals ? 2 : 0,
      minimumFractionDigits: opts.decimals ? 2 : 0,
    })
  );
}

/** Indian short format: 16.6L, 1.2Cr, 45K */
export function compact(n: number) {
  if (n >= 1e7) return +(n / 1e7).toFixed(1) + "Cr";
  if (n >= 1e5) return +(n / 1e5).toFixed(1) + "L";
  if (n >= 1e3) return +(n / 1e3).toFixed(1) + "K";
  return String(Math.round(n));
}

export function depositBreakdown(budget: number, feeRate = PLATFORM_FEE) {
  const fee = Math.round(budget * feeRate);
  const gst = Math.round(fee * GST_ON_FEE);
  return { budget, fee, gst, total: budget + fee + gst };
}

/** How many verified views the budget buys. ₹50,000 @ ₹30/1K → 16.6L views */
export function viewsForBudget(budget: number, ratePer1k: number) {
  if (ratePer1k <= 0) return 0;
  return Math.floor((budget / ratePer1k) * 1000);
}

export function earningForViews(views: number, ratePer1k: number) {
  return Math.round((views / 1000) * ratePer1k * 100) / 100;
}

export function daysBetween(a: string | number | Date, b: string | number | Date) {
  return (new Date(b).getTime() - new Date(a).getTime()) / 86_400_000;
}

export function timeAgo(iso: string, now = Date.now()) {
  const s = Math.max(0, (now - new Date(iso).getTime()) / 1000);
  if (s < 60) return "abhi";
  if (s < 3600) return `${Math.floor(s / 60)} min pehle`;
  if (s < 86400) return `${Math.floor(s / 3600)} ghante pehle`;
  return `${Math.floor(s / 86400)} din pehle`;
}

export function daysLeft(iso: string, now = Date.now()) {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - now) / 86_400_000));
}
