# ClipKaro: clipping marketplace (MVP)

Brands aur creators apne videos ke short clips banwate hain. Clippers ko **sirf verified views** ka paisa milta hai. Platform paisa pehle escrow me rakhta hai, views verify karta hai, aur har campaign pe fee leta hai.

Ye repo business plan ke **Phase 1 (MVP)** ka working frontend + business logic hai. Isme teen views hain: Clipper, Creator/Brand aur Ops/Admin.

## Chalao

```bash
npm install
npm run dev     # http://localhost:3000
```

Upar navbar me **Clipper / Creator/Brand / Admin** switch karke teeno views dekho. Data browser me save hota hai (localStorage). ↺ button se demo data reset hota hai.

## Pages

| Route | Kiske liye | Kya hai |
|---|---|---|
| `/` | Sab | Landing: dono audiences, how-it-works, ROI/earning calculator, fraud rules, FAQ |
| `/login` | Sab | Phone/email OTP + role selection |
| `/campaigns` | Clipper | Marketplace: search, platform/category filter, sort, escrow total |
| `/campaigns/[id]` | Clipper | Brief, earning examples, rules, source, leaderboard, rules-checklist submit |
| `/clipper` | Clipper | Earnings (available/hold/lifetime), views chart, clips with status timeline, referral, recommendations |
| `/clipper/wallet` | Clipper | Hold → Available → Withdrawn, UPI withdraw (min ₹200, KYC), payouts, ledger |
| `/clipper/accounts` | Clipper | OAuth accounts, eligibility (30 din, followers) |
| `/brand` | Brand | Views, effective CPM, spend, escrow, review queue, campaigns, billing |
| `/brand/new` | Brand | 4-step wizard with live views estimate, fee + GST, copyright attestation |
| `/brand/campaigns/[id]` | Brand | Analytics, platform split, approve/reject with reasons, pause, end & refund |
| `/admin` | Ops | Weekly KPIs, fraud flags, clip review, payouts (first-payout manual), tracking cron |

## Code structure

```
lib/money.ts    fee 15%, GST 18%, 7-din hold, min ₹200, INR formatting
lib/fraud.ts    plan ke fraud rules: account age, followers, engagement <0.5%, spike, duplicate
lib/engine.ts   saare actions: createCampaign, submitClip, reviewSubmission, runTrackingTick,
                resolveFlags, requestWithdraw, decidePayout, endCampaign, wallet selectors
lib/seed.ts     demo brands, clippers, campaigns, snapshots, ledger
lib/store.tsx   demo data layer (production me isko Supabase se replace karo)
supabase/schema.sql   8 tables + RLS + wallet view
docs/UX-ANALYSIS.md   competitor + creator/clipper UX analysis
```

`lib/engine.ts` ke functions pure hain (DB in → DB out). Production me har function ek Supabase Edge Function / RPC ban jaata hai:

- `createCampaign` → Razorpay payment webhook ke baad
- `runTrackingTick` → Supabase cron har 6–12 ghante (YouTube Data API, Instagram Graph API)
- `decidePayout` → RazorpayX / Cashfree Payouts

## Production ke liye next steps

1. Supabase project banao, `supabase/schema.sql` chalao, Auth me phone OTP on karo
2. `lib/store.tsx` ko Supabase queries se replace karo (same types `lib/types.ts`)
3. Razorpay (deposit) + RazorpayX (payout) webhooks → Edge Functions
4. YouTube Data API key + Meta app (Instagram Graph API, Business/Creator accounts)
5. Vercel pe deploy karo
6. ToS, Privacy (DPDP), refund policy: CA/lawyer se final karwao
