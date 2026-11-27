// Fraud rules from the plan ("Fraud ke rules shuru ke liye").
import type { Flag, FlagReason, SocialAccount, Submission, ViewSnapshot } from "./types";
import { daysBetween } from "./money";

export const FRAUD_RULES = {
  minAccountAgeDays: 30, // rule 1
  minFollowers: 100, // rule 1 — "kuch real followers"
  minEngagementRate: 0.005, // rule 2 — (likes + comments) / views < 0.5%
  minViewsForEngagementCheck: 2000,
  spikeViews: 100_000, // rule 3 — jump of 1L+ views between two checks…
  spikeMultiplier: 5, // …and >5x the previous total
  holdDays: 7, // rule 5
  manualFirstPayouts: 2, // rule 6
};

export const FLAG_LABEL: Record<FlagReason, string> = {
  account_too_new: "Account 30 din se naya",
  low_followers: "Bahut kam followers",
  low_engagement: "Engagement 0.5% se kam",
  view_spike: "Views me achanak spike",
  duplicate_clip: "Duplicate clip",
};

type NewFlag = Pick<Flag, "reason" | "detail">;

export function checkAccount(acc: SocialAccount, now = Date.now()): NewFlag[] {
  const out: NewFlag[] = [];
  const age = daysBetween(acc.account_created_at, now);
  if (age < FRAUD_RULES.minAccountAgeDays)
    out.push({ reason: "account_too_new", detail: `@${acc.handle} sirf ${Math.floor(age)} din purana hai` });
  if (acc.followers < FRAUD_RULES.minFollowers)
    out.push({ reason: "low_followers", detail: `@${acc.handle} ke ${acc.followers} followers` });
  return out;
}

export function checkDuplicate(sub: Pick<Submission, "id" | "post_url" | "campaign_id">, all: Submission[]): NewFlag[] {
  const norm = normalizeUrl(sub.post_url);
  const dup = all.find((s) => s.id !== sub.id && normalizeUrl(s.post_url) === norm);
  return dup ? [{ reason: "duplicate_clip", detail: `Ye link pehle bhi submit hua hai (${dup.id})` }] : [];
}

/** Run on every tracking tick with the latest snapshots (oldest → newest). */
export function checkSnapshots(snaps: ViewSnapshot[]): NewFlag[] {
  const out: NewFlag[] = [];
  const last = snaps[snaps.length - 1];
  if (!last) return out;
  if (last.views >= FRAUD_RULES.minViewsForEngagementCheck) {
    const er = (last.likes + last.comments) / last.views;
    if (er < FRAUD_RULES.minEngagementRate)
      out.push({ reason: "low_engagement", detail: `Engagement ${(er * 100).toFixed(2)}% (${last.views.toLocaleString("en-IN")} views)` });
  }
  const prev = snaps[snaps.length - 2];
  if (prev) {
    const jump = last.views - prev.views;
    if (jump >= FRAUD_RULES.spikeViews && last.views > prev.views * FRAUD_RULES.spikeMultiplier)
      out.push({ reason: "view_spike", detail: `+${jump.toLocaleString("en-IN")} views ek check me` });
  }
  return out;
}

export function normalizeUrl(u: string) {
  return u.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[?#].*$/, "").replace(/\/$/, "");
}

export function detectPlatform(url: string): "youtube" | "instagram" | "tiktok" | null {
  const u = url.toLowerCase();
  if (u.includes("youtube.com/shorts") || u.includes("youtu.be")) return "youtube";
  if (u.includes("instagram.com/reel") || u.includes("instagram.com/p/")) return "instagram";
  if (u.includes("tiktok.com")) return "tiktok";
  return null;
}
