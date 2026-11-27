import type { Campaign, DB, Platform, Submission, Transaction, ViewSnapshot } from "./types";
import { depositBreakdown, earningForViews, HOLD_DAYS } from "./money";

// Deterministic pseudo-random so server & client render the same seed.
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const D = 86_400_000;
const H = 3_600_000;

export const DEMO_IDS = { brand: "u_brand1", clipper: "u_clip1", admin: "u_admin" } as const;

export function seed(now = Date.now()): DB {
  const r = rng(42);
  const iso = (msAgo: number) => new Date(now - msAgo).toISOString();
  const future = (ms: number) => new Date(now + ms).toISOString();

  const users: DB["users"] = [
    { id: "u_brand1", name: "Desi Gyaan Podcast", email: "team@desigyaan.in", phone: "+91 98xxxxxx01", role: "brand", kyc_status: "verified", avatar: "DG" },
    { id: "u_brand2", name: "FitDesi App", email: "growth@fitdesi.app", phone: "+91 98xxxxxx02", role: "brand", kyc_status: "verified", avatar: "FD" },
    { id: "u_brand3", name: "Sur Records", email: "promo@surrecords.in", phone: "+91 98xxxxxx03", role: "brand", kyc_status: "verified", avatar: "SR" },
    { id: "u_brand4", name: "PaisaWise with Neha", email: "hello@paisawise.in", phone: "+91 98xxxxxx04", role: "brand", kyc_status: "verified", avatar: "PW" },
    { id: "u_clip1", name: "Aman Verma", email: "aman@example.com", phone: "+91 98xxxxxx11", role: "clipper", kyc_status: "verified", avatar: "AV", upi: "aman@okaxis", pan: "ABCDE1234F", referral_code: "AMAN10" },
    { id: "u_clip2", name: "Riya Sharma", email: "riya@example.com", phone: "+91 98xxxxxx12", role: "clipper", kyc_status: "verified", avatar: "RS", upi: "riya@ybl" },
    { id: "u_clip3", name: "Kabir Khan", email: "kabir@example.com", phone: "+91 98xxxxxx13", role: "clipper", kyc_status: "pending", avatar: "KK", upi: "kabir@paytm" },
    { id: "u_clip4", name: "Sneha Patil", email: "sneha@example.com", phone: "+91 98xxxxxx14", role: "clipper", kyc_status: "verified", avatar: "SP", upi: "sneha@okicici" },
    { id: "u_clip5", name: "Rohit Yadav", email: "rohit@example.com", phone: "+91 98xxxxxx15", role: "clipper", kyc_status: "verified", avatar: "RY", upi: "rohit@ybl" },
    { id: "u_clip6", name: "BotFarm99", email: "x@example.com", phone: "+91 98xxxxxx16", role: "clipper", kyc_status: "none", avatar: "B9" },
    { id: "u_admin", name: "Ops Team", email: "ops@clipkaro.in", phone: "+91 98xxxxxx00", role: "admin", kyc_status: "verified", avatar: "OP" },
  ];

  const social_accounts: DB["social_accounts"] = [
    { id: "sa1", user_id: "u_clip1", platform: "instagram", handle: "aman.clips", followers: 18400, account_created_at: iso(420 * D), verified: true },
    { id: "sa2", user_id: "u_clip1", platform: "youtube", handle: "AmanShorts", followers: 9200, account_created_at: iso(300 * D), verified: true },
    { id: "sa3", user_id: "u_clip2", platform: "instagram", handle: "riya.reels", followers: 52000, account_created_at: iso(700 * D), verified: true },
    { id: "sa4", user_id: "u_clip3", platform: "youtube", handle: "KabirEdits", followers: 3100, account_created_at: iso(90 * D), verified: true },
    { id: "sa5", user_id: "u_clip4", platform: "instagram", handle: "podcast.moments", followers: 120000, account_created_at: iso(900 * D), verified: true },
    { id: "sa6", user_id: "u_clip5", platform: "youtube", handle: "RohitClipsHQ", followers: 26000, account_created_at: iso(500 * D), verified: true },
    { id: "sa7", user_id: "u_clip6", platform: "instagram", handle: "viral_bot_99", followers: 40, account_created_at: iso(9 * D), verified: true },
  ];

  const mk = (c: Omit<Campaign, "created_at"> & { createdDaysAgo: number }): Campaign => {
    const { createdDaysAgo, ...rest } = c;
    return { ...rest, created_at: iso(createdDaysAgo * D) };
  };

  const campaigns: Campaign[] = [
    mk({ id: "c1", brand_id: "u_brand1", brand_name: "Desi Gyaan Podcast", title: "Desi Gyaan Ep. 112 — Startup Failures", description: "Hamare latest episode ke best moments clip karo. Founder stories, funny moments aur strong opinions — jo 30 sec me hook kare.", category: "Podcast", language: "Hindi", budget: 50000, spent: 21450, rate_per_1k: 30, max_payout_per_clip: 5000, min_views_to_qualify: 1000, rules: ["Clip 15–60 sec ki ho, vertical 9:16", "Hindi/Hinglish captions zaroori", "Caption me @desigyaan tag karo + #ad", "Koi copyrighted music nahi", "Re-upload ya same clip dobara nahi"], source_links: ["https://youtube.com/watch?v=desigyaan112", "https://drive.google.com/desigyaan-raw"], platforms: ["instagram", "youtube"], status: "live", createdDaysAgo: 12, end_date: future(18 * D), featured: true, thumb: "violet" }),
    mk({ id: "c2", brand_id: "u_brand2", brand_name: "FitDesi App", title: "FitDesi — 'Ghar pe workout' UGC clips", description: "App ke workout demo videos se short clips banao. Before/after aur 'ek din me kitna khaya' type hooks best perform karte hain.", category: "App", language: "Hinglish", budget: 80000, spent: 61200, rate_per_1k: 25, max_payout_per_clip: 6000, min_views_to_qualify: 2000, rules: ["App ka naam pehle 3 sec me dikhe", "Link in bio / pinned comment", "#ad label zaroori (ASCI)", "Medical claims mat karo"], source_links: ["https://drive.google.com/fitdesi-assets"], platforms: ["instagram", "youtube"], status: "live", createdDaysAgo: 20, end_date: future(6 * D), thumb: "lime" }),
    mk({ id: "c3", brand_id: "u_brand3", brand_name: "Sur Records", title: "'Barish Wali Raat' — song launch clips", description: "Naye single ka hook step aur emotional moments clip karo. Trending audio use karna allowed hai — sirf hamara track.", category: "Music", language: "Hindi", budget: 120000, spent: 18000, rate_per_1k: 20, min_views_to_qualify: 5000, rules: ["Sirf official track use karo", "Lip-sync / dance / lyrics edit sab allowed", "Song name caption me"], source_links: ["https://youtube.com/watch?v=barishwaliraat"], platforms: ["instagram", "youtube", "tiktok"], status: "live", createdDaysAgo: 4, end_date: future(26 * D), featured: true, thumb: "pink" }),
    mk({ id: "c4", brand_id: "u_brand4", brand_name: "PaisaWise with Neha", title: "PaisaWise — SIP & tax saving tips", description: "Neha ke long videos se 1-tip-per-clip format. Simple language, on-screen text bada rakho.", category: "Finance", language: "Hinglish", budget: 40000, spent: 9600, rate_per_1k: 40, max_payout_per_clip: 4000, min_views_to_qualify: 1000, rules: ["Koi guaranteed return wali line mat likho", "Disclaimer text end me", "Caption me #ad"], source_links: ["https://youtube.com/@paisawise"], platforms: ["youtube", "instagram"], status: "live", createdDaysAgo: 7, end_date: future(23 * D), thumb: "amber" }),
    mk({ id: "c5", brand_id: "u_brand1", brand_name: "Desi Gyaan Podcast", title: "Desi Gyaan — Best of Season 3", description: "Season 3 ke top 20 moments. Pehle hi bahut clips aa chuke hain — unique angles dhoondo.", category: "Podcast", language: "Hindi", budget: 30000, spent: 30000, rate_per_1k: 30, min_views_to_qualify: 1000, rules: ["Vertical 9:16", "Captions zaroori"], source_links: ["https://youtube.com/playlist?desigyaan-s3"], platforms: ["instagram", "youtube"], status: "completed", createdDaysAgo: 45, end_date: iso(10 * D), thumb: "violet" }),
    mk({ id: "c6", brand_id: "u_brand2", brand_name: "FitDesi App", title: "FitDesi — 30 din challenge (Hindi)", description: "Transformation challenge ke daily vlogs se clips.", category: "App", language: "Hindi", budget: 25000, spent: 2100, rate_per_1k: 22, min_views_to_qualify: 1000, rules: ["Challenge hashtag #FitDesi30", "#ad label"], source_links: ["https://drive.google.com/fitdesi-30"], platforms: ["instagram"], status: "live", createdDaysAgo: 2, end_date: future(28 * D), thumb: "lime" }),
    mk({ id: "c7", brand_id: "u_brand3", brand_name: "Sur Records", title: "Indie Bhajan Remix — reels", description: "Lo-fi bhajan remix ke visual clips.", category: "Music", language: "Hindi", budget: 15000, spent: 3900, rate_per_1k: 18, min_views_to_qualify: 2000, rules: ["Official audio only"], source_links: ["https://youtube.com/watch?v=bhajanremix"], platforms: ["instagram", "youtube"], status: "live", createdDaysAgo: 9, end_date: future(12 * D), thumb: "sky" }),
  ];

  // ---- submissions + snapshots
  const submissions: Submission[] = [];
  const view_snapshots: ViewSnapshot[] = [];
  const transactions: Transaction[] = [];

  type S = { id: string; c: string; u: string; sa: string; p: Platform; status: Submission["status"]; views: number; ageH: number; er?: number; reason?: string };
  const list: S[] = [
    { id: "s1", c: "c1", u: "u_clip1", sa: "sa1", p: "instagram", status: "approved", views: 184_300, ageH: 240 },
    { id: "s2", c: "c1", u: "u_clip1", sa: "sa2", p: "youtube", status: "approved", views: 62_100, ageH: 150 },
    { id: "s3", c: "c2", u: "u_clip1", sa: "sa1", p: "instagram", status: "approved", views: 241_000, ageH: 400 },
    { id: "s4", c: "c4", u: "u_clip1", sa: "sa2", p: "youtube", status: "pending", views: 0, ageH: 5 },
    { id: "s5", c: "c3", u: "u_clip1", sa: "sa1", p: "instagram", status: "rejected", views: 0, ageH: 30, reason: "Song ka official audio use nahi kiya — rule #1" },
    { id: "s6", c: "c5", u: "u_clip1", sa: "sa1", p: "instagram", status: "approved", views: 310_000, ageH: 900 },
    { id: "s7", c: "c1", u: "u_clip2", sa: "sa3", p: "instagram", status: "approved", views: 402_000, ageH: 200 },
    { id: "s8", c: "c1", u: "u_clip4", sa: "sa5", p: "instagram", status: "approved", views: 66_500, ageH: 90 },
    { id: "s9", c: "c1", u: "u_clip5", sa: "sa6", p: "youtube", status: "pending", views: 0, ageH: 3 },
    { id: "s10", c: "c1", u: "u_clip3", sa: "sa4", p: "youtube", status: "pending", views: 0, ageH: 8 },
    { id: "s11", c: "c1", u: "u_clip6", sa: "sa7", p: "instagram", status: "flagged", views: 220_000, ageH: 20, er: 0.0011 },
    { id: "s12", c: "c2", u: "u_clip2", sa: "sa3", p: "instagram", status: "approved", views: 1_210_000, ageH: 380 },
    { id: "s13", c: "c2", u: "u_clip4", sa: "sa5", p: "instagram", status: "approved", views: 997_000, ageH: 300 },
    { id: "s14", c: "c3", u: "u_clip4", sa: "sa5", p: "instagram", status: "approved", views: 900_000, ageH: 70 },
    { id: "s15", c: "c4", u: "u_clip5", sa: "sa6", p: "youtube", status: "approved", views: 240_000, ageH: 120 },
    { id: "s16", c: "c7", u: "u_clip2", sa: "sa3", p: "instagram", status: "approved", views: 216_000, ageH: 150 },
    { id: "s17", c: "c6", u: "u_clip5", sa: "sa6", p: "youtube", status: "approved", views: 95_000, ageH: 30 },
  ];

  for (const s of list) {
    const camp = campaigns.find((c) => c.id === s.c)!;
    const handle = social_accounts.find((a) => a.id === s.sa)!.handle;
    const url =
      s.p === "youtube" ? `https://youtube.com/shorts/${s.id}${handle.toLowerCase()}` : `https://instagram.com/reel/${s.id}_${handle.replace(".", "")}`;
    const earned = s.status === "approved" ? earningForViews(s.views, camp.rate_per_1k) : 0;
    const capped = camp.max_payout_per_clip ? Math.min(earned, camp.max_payout_per_clip) : earned;
    submissions.push({
      id: s.id, campaign_id: s.c, clipper_id: s.u, social_account_id: s.sa, post_url: url, platform: s.p, status: s.status,
      views: s.views, paid_views: s.status === "approved" ? s.views : 0, earned: capped, reject_reason: s.reason,
      created_at: iso(s.ageH * H), last_checked: s.views ? iso(2 * H) : undefined,
    });

    if (s.views > 0) {
      // snapshots every 12h with an S-curve growth shape
      const n = Math.max(2, Math.min(12, Math.floor(s.ageH / 12)));
      for (let i = 1; i <= n; i++) {
        const t = i / n;
        const shape = s.status === "flagged" && i === n ? 1 : s.status === "flagged" ? 0.04 * t : 1 - Math.pow(1 - t, 2.2);
        const v = Math.round(s.views * shape);
        const er = s.er ?? 0.03 + r() * 0.05;
        view_snapshots.push({
          id: `vs_${s.id}_${i}`, submission_id: s.id, views: v, likes: Math.round(v * er * 0.9), comments: Math.round(v * er * 0.1),
          checked_at: iso((s.ageH - (s.ageH * i) / n) * H + 2 * H),
        });
      }
    }

    if (capped > 0) {
      // Split earning into a few ledger rows so some are still on hold.
      const parts = [0.5, 0.3, 0.2];
      parts.forEach((p, i) => {
        const created = now - (s.ageH * H * (parts.length - i)) / parts.length;
        transactions.push({
          id: `tx_e_${s.id}_${i}`, user_id: s.u, campaign_id: s.c, submission_id: s.id, type: "earning",
          amount: Math.round(capped * p * 100) / 100, note: `${camp.title} — views payout`,
          created_at: new Date(created).toISOString(), release_at: new Date(created + HOLD_DAYS * D).toISOString(),
        });
      });
    }
  }

  // Recompute spent from seeded earnings so numbers stay consistent (except fully-spent c5)
  for (const c of campaigns) {
    const sum = submissions.filter((s) => s.campaign_id === c.id).reduce((a, s) => a + s.earned, 0);
    c.spent = c.status === "completed" ? c.budget : Math.min(c.budget, Math.round(sum));
  }

  // Brand deposits + fee rows
  for (const c of campaigns) {
    const b = depositBreakdown(c.budget);
    transactions.push({ id: `tx_d_${c.id}`, user_id: c.brand_id, campaign_id: c.id, type: "deposit", amount: c.budget, note: `${c.title} — escrow deposit`, created_at: c.created_at });
    transactions.push({ id: `tx_f_${c.id}`, user_id: c.brand_id, campaign_id: c.id, type: "fee", amount: b.fee + b.gst, note: `Platform fee 15% + GST`, created_at: c.created_at });
  }

  transactions.push({ id: "tx_ref1", user_id: "u_clip1", type: "referral_bonus", amount: 250, note: "Referral bonus — Kabir ki pehli kamaai ka 10%", created_at: iso(15 * D) });
  transactions.push({ id: "tx_w1", user_id: "u_clip1", type: "withdrawal", amount: 5000, note: "UPI withdrawal → aman@okaxis", created_at: iso(14 * D) });
  transactions.push({ id: "tx_w2", user_id: "u_clip1", type: "withdrawal", amount: 4000, note: "UPI withdrawal → aman@okaxis", created_at: iso(5 * D) });

  const payouts: DB["payouts"] = [
    { id: "po1", clipper_id: "u_clip1", amount: 5000, method: "UPI · aman@okaxis", status: "paid", reference_id: "RZPX_8F21K", created_at: iso(14 * D), first_payout: true },
    { id: "po2", clipper_id: "u_clip1", amount: 4000, method: "UPI · aman@okaxis", status: "paid", reference_id: "RZPX_9A77Q", created_at: iso(5 * D), first_payout: true },
    { id: "po3", clipper_id: "u_clip2", amount: 12000, method: "UPI · riya@ybl", status: "requested", created_at: iso(6 * H), first_payout: false },
    { id: "po4", clipper_id: "u_clip4", amount: 3000, method: "UPI · sneha@okicici", status: "requested", created_at: iso(20 * H), first_payout: true },
  ];

  const flags: DB["flags"] = [
    { id: "f1", submission_id: "s11", reason: "account_too_new", detail: "@viral_bot_99 sirf 9 din purana hai", created_at: iso(20 * H) },
    { id: "f2", submission_id: "s11", reason: "low_followers", detail: "@viral_bot_99 ke 40 followers", created_at: iso(20 * H) },
    { id: "f3", submission_id: "s11", reason: "low_engagement", detail: "Engagement 0.11% (2,20,000 views)", created_at: iso(2 * H) },
    { id: "f4", submission_id: "s11", reason: "view_spike", detail: "+2,11,200 views ek check me", created_at: iso(2 * H) },
  ];

  const notifications: DB["notifications"] = [
    { id: "n1", user_id: "u_clip1", text: "Tumhara clip 'Startup Failures' approve ho gaya 🎉", created_at: iso(140 * H), read: false },
    { id: "n2", user_id: "u_clip1", text: "₹4,000 tumhare UPI me bhej diye gaye (RZPX_9A77Q)", created_at: iso(5 * D), read: true },
    { id: "n3", user_id: "u_clip1", text: "Clip reject hua: official audio use nahi kiya", created_at: iso(28 * H), read: false },
    { id: "n4", user_id: "u_brand1", text: "3 naye clips review ke liye aaye hain", created_at: iso(3 * H), read: false },
  ];

  return { users, social_accounts, campaigns, submissions, view_snapshots, transactions, payouts, flags, notifications };
}
