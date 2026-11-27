// Pure business logic: every action takes the DB and returns a new DB.
// In production each function maps to a Supabase RPC / Edge Function (see supabase/schema.sql).
import type { Campaign, DB, Flag, Platform, Submission, Transaction } from "./types";
import { checkAccount, checkDuplicate, checkSnapshots, detectPlatform, FRAUD_RULES } from "./fraud";
import { depositBreakdown, earningForViews, HOLD_DAYS, MIN_BUDGET, MIN_RATE, MIN_WITHDRAW } from "./money";

const D = 86_400_000;
let counter = 0;
export const uid = (p: string) => `${p}_${Date.now().toString(36)}${(counter++).toString(36)}`;

export class EngineError extends Error {}

function notify(db: DB, user_id: string, text: string, now: number): DB {
  return { ...db, notifications: [{ id: uid("n"), user_id, text, created_at: new Date(now).toISOString(), read: false }, ...db.notifications] };
}

// ------------------------------------------------------------------ campaigns
export interface NewCampaignInput {
  brand_id: string;
  title: string;
  description: string;
  category: string;
  language: string;
  budget: number;
  rate_per_1k: number;
  max_payout_per_clip?: number;
  min_views_to_qualify: number;
  rules: string[];
  source_links: string[];
  platforms: Platform[];
  duration_days: number;
}

export function createCampaign(db: DB, i: NewCampaignInput, now = Date.now()): { db: DB; id: string } {
  if (!i.title.trim()) throw new EngineError("Campaign ka title daalo");
  if (i.budget < MIN_BUDGET) throw new EngineError(`Minimum budget ₹${MIN_BUDGET.toLocaleString("en-IN")} hai`);
  if (i.rate_per_1k < MIN_RATE) throw new EngineError(`Rate kam se kam ₹${MIN_RATE}/1K rakho`);
  if (!i.platforms.length) throw new EngineError("Kam se kam ek platform chuno");
  if (!i.source_links.filter(Boolean).length) throw new EngineError("Source video ka link daalo");
  const brand = db.users.find((u) => u.id === i.brand_id)!;
  const id = uid("c");
  const created_at = new Date(now).toISOString();
  const c: Campaign = {
    id, brand_id: i.brand_id, brand_name: brand.name, title: i.title.trim(), description: i.description.trim(), category: i.category, language: i.language,
    budget: i.budget, spent: 0, rate_per_1k: i.rate_per_1k, max_payout_per_clip: i.max_payout_per_clip || undefined, min_views_to_qualify: i.min_views_to_qualify,
    rules: i.rules.filter((r) => r.trim()), source_links: i.source_links.filter((r) => r.trim()), platforms: i.platforms, status: "live",
    created_at, end_date: new Date(now + i.duration_days * D).toISOString(), thumb: ["violet", "lime", "pink", "amber", "sky"][Math.floor(Math.random() * 5)],
  };
  const b = depositBreakdown(i.budget);
  const tx: Transaction[] = [
    { id: uid("tx"), user_id: i.brand_id, campaign_id: id, type: "deposit", amount: i.budget, note: `${c.title} — escrow deposit (Razorpay)`, created_at },
    { id: uid("tx"), user_id: i.brand_id, campaign_id: id, type: "fee", amount: b.fee + b.gst, note: "Platform fee 15% + GST", created_at },
  ];
  return { db: { ...db, campaigns: [c, ...db.campaigns], transactions: [...tx, ...db.transactions] }, id };
}

export function setCampaignStatus(db: DB, id: string, status: "live" | "paused"): DB {
  return { ...db, campaigns: db.campaigns.map((c) => (c.id === id ? { ...c, status } : c)) };
}

/** End early: remaining escrow is refunded to the brand wallet (plan: refund ya agle campaign me credit). */
export function endCampaign(db: DB, id: string, now = Date.now()): DB {
  const c = db.campaigns.find((x) => x.id === id)!;
  const remaining = Math.max(0, c.budget - c.spent);
  let next: DB = { ...db, campaigns: db.campaigns.map((x) => (x.id === id ? { ...x, status: "completed" } : x)) };
  if (remaining > 0)
    next = {
      ...next,
      transactions: [{ id: uid("tx"), user_id: c.brand_id, campaign_id: id, type: "refund", amount: remaining, note: `${c.title} — bacha hua budget wapas`, created_at: new Date(now).toISOString() }, ...next.transactions],
    };
  return notify(next, c.brand_id, `Campaign "${c.title}" band hua. ₹${remaining.toLocaleString("en-IN")} wallet me wapas.`, now);
}

// ------------------------------------------------------------------ submissions
export function submitClip(db: DB, i: { campaign_id: string; clipper_id: string; social_account_id: string; post_url: string }, now = Date.now()): DB {
  const c = db.campaigns.find((x) => x.id === i.campaign_id);
  if (!c || c.status !== "live") throw new EngineError("Ye campaign abhi live nahi hai");
  if (c.budget - c.spent <= 0) throw new EngineError("Campaign ka budget khatam ho gaya");
  const acc = db.social_accounts.find((a) => a.id === i.social_account_id && a.user_id === i.clipper_id);
  if (!acc) throw new EngineError("Pehle apna social account connect karo");
  const platform = detectPlatform(i.post_url);
  if (!platform) throw new EngineError("Sahi Reel / Shorts / TikTok link daalo");
  if (platform !== acc.platform) throw new EngineError(`Link ${platform} ka hai, account ${acc.platform} ka`);
  if (!c.platforms.includes(platform)) throw new EngineError(`Ye campaign ${platform} accept nahi karta`);

  const id = uid("s");
  const sub: Submission = {
    id, campaign_id: c.id, clipper_id: i.clipper_id, social_account_id: acc.id, post_url: i.post_url.trim(), platform,
    status: "pending", views: 0, paid_views: 0, earned: 0, created_at: new Date(now).toISOString(),
  };
  const found = [...checkAccount(acc, now), ...checkDuplicate(sub, db.submissions)];
  if (found.some((f) => f.reason === "duplicate_clip")) throw new EngineError("Ye link pehle hi submit ho chuka hai");
  if (found.length) sub.status = "flagged";
  const flags: Flag[] = found.map((f) => ({ id: uid("f"), submission_id: id, ...f, created_at: sub.created_at }));
  let next: DB = { ...db, submissions: [sub, ...db.submissions], flags: [...flags, ...db.flags] };
  next = notify(next, c.brand_id, `Naya clip aaya: "${c.title}"`, now);
  return next;
}

export function reviewSubmission(db: DB, id: string, approve: boolean, reason?: string, now = Date.now()): DB {
  const s = db.submissions.find((x) => x.id === id)!;
  const c = db.campaigns.find((x) => x.id === s.campaign_id)!;
  const status = approve ? "approved" : "rejected";
  let next: DB = {
    ...db,
    submissions: db.submissions.map((x) => (x.id === id ? { ...x, status, reject_reason: approve ? undefined : reason || "Rules follow nahi hue" } : x)),
    flags: db.flags.map((f) => (f.submission_id === id && !f.decision ? { ...f, decision: approve ? "cleared" : "rejected" } : f)),
  };
  next = notify(next, s.clipper_id, approve ? `Clip approve ho gaya: "${c.title}" 🎉 Ab views track honge.` : `Clip reject hua: ${reason || "Rules follow nahi hue"}`, now);
  return next;
}

// ------------------------------------------------------------------ tracking cron
/**
 * Simulates the 6–12h cron: fetch views for every approved/flagged clip, store a snapshot,
 * run fraud checks, and convert new verified views into held earnings.
 */
export function runTrackingTick(db: DB, now = Date.now(), opts: { hours?: number } = {}): { db: DB; log: string[] } {
  const hours = opts.hours ?? 12;
  const log: string[] = [];
  let next: DB = { ...db, submissions: [...db.submissions], campaigns: [...db.campaigns], view_snapshots: [...db.view_snapshots], transactions: [...db.transactions], flags: [...db.flags] };
  const ts = new Date(now).toISOString();

  for (let idx = 0; idx < next.submissions.length; idx++) {
    const s = next.submissions[idx];
    if (s.status !== "approved" && s.status !== "flagged") continue;
    const cIdx = next.campaigns.findIndex((c) => c.id === s.campaign_id);
    const c = next.campaigns[cIdx];
    if (c.status !== "live") continue;

    // --- fetch (simulated API response)
    const isBot = s.clipper_id === "u_clip6";
    const base = s.views === 0 ? 3000 + Math.random() * 30000 : s.views * (0.04 + Math.random() * 0.22) * (hours / 12);
    const grown = Math.round(s.views + base);
    const er = isBot ? 0.001 : 0.025 + Math.random() * 0.05;
    const snap = { id: uid("vs"), submission_id: s.id, views: grown, likes: Math.round(grown * er * 0.9), comments: Math.round(grown * er * 0.1), checked_at: ts };
    next.view_snapshots.push(snap);

    const snaps = next.view_snapshots.filter((v) => v.submission_id === s.id).sort((a, b) => a.checked_at.localeCompare(b.checked_at));
    const issues = checkSnapshots(snaps).filter((f) => !next.flags.some((x) => x.submission_id === s.id && x.reason === f.reason && !x.decision));
    let updated: Submission = { ...s, views: grown, last_checked: ts };

    if (issues.length || s.status === "flagged") {
      issues.forEach((f) => next.flags.push({ id: uid("f"), submission_id: s.id, ...f, created_at: ts }));
      updated.status = "flagged";
      if (issues.length) log.push(`⚠ ${s.id}: ${issues.map((i) => i.reason).join(", ")} — payout hold`);
      next.submissions[idx] = updated;
      continue;
    }

    // --- pay new verified views
    if (grown < c.min_views_to_qualify) {
      next.submissions[idx] = updated;
      log.push(`… ${s.id}: ${grown} views (qualify @ ${c.min_views_to_qualify})`);
      continue;
    }
    const newViews = grown - s.paid_views;
    let amount = earningForViews(newViews, c.rate_per_1k);
    if (c.max_payout_per_clip) amount = Math.min(amount, Math.max(0, c.max_payout_per_clip - s.earned));
    amount = Math.min(amount, c.budget - c.spent);
    amount = Math.floor(amount * 100) / 100;
    if (amount > 0) {
      next.transactions.push({
        id: uid("tx"), user_id: s.clipper_id, campaign_id: c.id, submission_id: s.id, type: "earning", amount,
        note: `${c.title} — ${newViews.toLocaleString("en-IN")} naye views`, created_at: ts, release_at: new Date(now + HOLD_DAYS * D).toISOString(),
      });
      updated = { ...updated, paid_views: grown, earned: Math.round((s.earned + amount) * 100) / 100 };
      const spent = Math.round((c.spent + amount) * 100) / 100;
      next.campaigns[cIdx] = { ...c, spent, status: spent >= c.budget ? "completed" : c.status };
      log.push(`✓ ${s.id}: +${newViews.toLocaleString("en-IN")} views → ₹${amount}`);
      if (spent >= c.budget) {
        log.push(`■ ${c.title}: budget khatam, campaign complete`);
        next = notify(next, c.brand_id, `"${c.title}" ka budget poora use ho gaya — campaign complete ✅`, now);
      }
    }
    next.submissions[idx] = updated;
  }
  return { db: next, log };
}

// ------------------------------------------------------------------ flags
export function resolveFlags(db: DB, submission_id: string, decision: "cleared" | "rejected", now = Date.now()): DB {
  const s = db.submissions.find((x) => x.id === submission_id)!;
  let next: DB = {
    ...db,
    flags: db.flags.map((f) => (f.submission_id === submission_id && !f.decision ? { ...f, decision } : f)),
    submissions: db.submissions.map((x) =>
      x.id === submission_id ? { ...x, status: decision === "cleared" ? "approved" : "rejected", reject_reason: decision === "rejected" ? "Fake/bot views — fraud review fail" : undefined } : x,
    ),
  };
  if (decision === "rejected") {
    // Earnings still on hold for this clip are forfeited (ToS: fake views pe earning zabt)
    const held = next.transactions.filter((t) => t.submission_id === submission_id && t.type === "earning" && t.release_at && new Date(t.release_at).getTime() > now);
    next = { ...next, transactions: next.transactions.filter((t) => !held.includes(t)) };
    next = notify(next, s.clipper_id, "Clip fraud review me reject hua. Hold wali earning zabt.", now);
  } else {
    next = notify(next, s.clipper_id, "Tumhare clip ka review clear ho gaya ✅", now);
  }
  return next;
}

// ------------------------------------------------------------------ wallet
export function clipperWallet(db: DB, userId: string, now = Date.now()) {
  const tx = db.transactions.filter((t) => t.user_id === userId);
  let onHold = 0, released = 0, withdrawn = 0, lifetime = 0;
  let nextRelease: string | undefined;
  for (const t of tx) {
    if (t.type === "earning" || t.type === "referral_bonus") {
      lifetime += t.amount;
      if (t.release_at && new Date(t.release_at).getTime() > now) {
        onHold += t.amount;
        if (!nextRelease || t.release_at < nextRelease) nextRelease = t.release_at;
      } else released += t.amount;
    }
    if (t.type === "withdrawal") withdrawn += t.amount;
  }
  const r2 = (n: number) => Math.round(n * 100) / 100;
  return { onHold: r2(onHold), available: r2(released - withdrawn), withdrawn: r2(withdrawn), lifetime: r2(lifetime), nextRelease };
}

export function requestWithdraw(db: DB, userId: string, amount: number, now = Date.now()): DB {
  const u = db.users.find((x) => x.id === userId)!;
  if (u.kyc_status !== "verified") throw new EngineError("Withdraw se pehle PAN/Aadhaar KYC complete karo");
  if (!u.upi) throw new EngineError("Pehle UPI ID add karo");
  if (amount < MIN_WITHDRAW) throw new EngineError(`Minimum withdrawal ₹${MIN_WITHDRAW} hai`);
  const w = clipperWallet(db, userId, now);
  if (amount > w.available) throw new EngineError("Itna balance available nahi hai");
  const paidBefore = db.payouts.filter((p) => p.clipper_id === userId && p.status === "paid").length;
  const ts = new Date(now).toISOString();
  return {
    ...db,
    payouts: [{ id: uid("po"), clipper_id: userId, amount, method: `UPI · ${u.upi}`, status: "requested", created_at: ts, first_payout: paidBefore < FRAUD_RULES.manualFirstPayouts }, ...db.payouts],
    transactions: [{ id: uid("tx"), user_id: userId, type: "withdrawal", amount, note: `UPI withdrawal → ${u.upi}`, created_at: ts }, ...db.transactions],
  };
}

export function decidePayout(db: DB, id: string, approve: boolean, now = Date.now()): DB {
  const p = db.payouts.find((x) => x.id === id)!;
  let next: DB = {
    ...db,
    payouts: db.payouts.map((x) => (x.id === id ? { ...x, status: approve ? "paid" : "rejected", reference_id: approve ? "RZPX_" + Math.random().toString(36).slice(2, 7).toUpperCase() : undefined } : x)),
  };
  if (!approve) {
    // release the reserved amount back to the wallet
    const tx = next.transactions.find((t) => t.user_id === p.clipper_id && t.type === "withdrawal" && t.amount === p.amount && t.created_at === p.created_at);
    if (tx) next = { ...next, transactions: next.transactions.filter((t) => t !== tx) };
  }
  return notify(next, p.clipper_id, approve ? `₹${p.amount.toLocaleString("en-IN")} tumhare ${p.method} me bhej diye 💸` : "Withdrawal reject hua — support se baat karo", now);
}

// ------------------------------------------------------------------ selectors
export function campaignStats(db: DB, campaignId: string) {
  const subs = db.submissions.filter((s) => s.campaign_id === campaignId);
  const approved = subs.filter((s) => s.status === "approved");
  const views = approved.reduce((a, s) => a + s.views, 0);
  const clippers = new Set(subs.map((s) => s.clipper_id)).size;
  return {
    subs, approved, views, clippers,
    pending: subs.filter((s) => s.status === "pending").length,
    flagged: subs.filter((s) => s.status === "flagged").length,
    rejected: subs.filter((s) => s.status === "rejected").length,
  };
}

/** Daily view totals for a set of submissions — feeds the area chart. */
export function viewsSeries(db: DB, submissionIds: string[], days = 14, now = Date.now()) {
  const out: { day: string; views: number }[] = [];
  for (let d = days - 1; d >= 0; d--) {
    const end = now - d * D;
    let total = 0;
    for (const id of submissionIds) {
      const snaps = db.view_snapshots.filter((v) => v.submission_id === id && new Date(v.checked_at).getTime() <= end);
      if (snaps.length) total += snaps.reduce((a, b) => (a.checked_at > b.checked_at ? a : b)).views;
    }
    out.push({ day: new Date(end).toLocaleDateString("en-IN", { day: "numeric", month: "short" }), views: total });
  }
  return out;
}
