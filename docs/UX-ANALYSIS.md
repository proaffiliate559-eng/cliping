# ClipKaro: UI/UX analysis aur design decisions

Ye doc batata hai ki clipping marketplaces (Whop Content Rewards jaise global platforms, aur Discord/Telegram pe chalne wale clipping programs) me kya kaam karta hai, kahan dikkat hoti hai, aur ClipKaro me **creator/brand** aur **clipper** dono ke liye kya design kiya gaya.

> Note: competitor patterns general observation hain, kisi platform ka official data nahi.

---

## 1. Market me common pattern

| Pattern | Kahan dikhta hai | Kya achha hai | Kya problem hai |
|---|---|---|---|
| Campaign card: rate per 1K + budget progress bar | Whop-style content rewards | Ek nazar me "kitna milega" aur "kitna bacha" | Bar ka matlab clear nahi ("paid out" vs "remaining"). Escrow ka koi signal nahi |
| Leaderboard / top earners | Discord clipping servers | Motivation aur social proof | Sirf top dikhta hai, naye clipper ko lagta hai jeet nahi sakta |
| Submit = sirf link paste | Lagbhag sab | Fast | Rules padhe bina submit hota hai, isliye rejections zyada |
| Payout via PayPal/crypto, USD | Global platforms | — | India ke liye bekaar: UPI nahi, FX loss, TDS/KYC clarity nahi |
| Manual views screenshot | Chhote programs | Koi API nahi chahiye | Fraud aasaan, brand ka trust nahi banta |
| English-only, dark "creator-economy" UI | Sab | Gen-Z ko familiar lagta hai | Hindi/Hinglish clippers aur Bharat ke brands ke liye door ka lagta hai |

## 2. Users ka nazariya

### 2a. Clipper (student, editor, page owner)

**Jobs to be done:** "Ghar baithe editing skill se paisa kamaana, bina dhokha khaye."

| Dar / sawaal | ClipKaro ka jawab (UI me kahan) |
|---|---|
| "Brand paisa dega bhi?" | Har card pe **🔒 Funded** badge. Campaign page pe "Escrow funded". Marketplace header me total ₹ escrow me (`/campaigns`) |
| "Mujhe kitna milega?" | Campaign page pe **10K / 1L / 5L views = ₹X** tiles, max/clip cap bhi dikhta hai. Landing pe clipper calculator |
| "Budget khatam to nahi ho gaya?" | Progress bar + "₹X bacha · Y views left". 85% ke baad bar amber hota hai |
| "Reject kyun hua?" | Har reject ke saath **reason** (brand preset reasons me se chunta hai). Clipper dashboard row expand karo, reason dikhega |
| "Paisa kahan atka hai?" | Wallet me 3 hisse: **Hold me (7 din) → Available → Withdraw kiya**. Har transaction pe unlock date. Submission pe 4-step timeline |
| "Rules miss ho gaye" | Submit se pehle **rules checklist** (har rule tick karna padta hai, #ad bhi). Link paste karte hi platform detect hota hai |
| "Followers kam hain" | Messaging me clear hai ki pay views pe hota hai, followers pe nahi. Eligibility rules Accounts page pe pehle se dikhte hain |
| Mobile pe kaam | Bottom tab bar (PWA), sticky action panel, single-column flows |

**Clipper dashboard ka hierarchy:** pehle paisa (Available + Withdraw CTA), phir hold, phir views, phir clips. Clipper ka pehla sawaal hamesha "kitna paisa, kab" hota hai.

### 2b. Creator / Brand (podcaster, YouTuber, app, music label)

**Jobs to be done:** "Kam kharche me zyada reach, bina fake views ka paisa diye, aur brand safe rahe."

| Dar / sawaal | ClipKaro ka jawab |
|---|---|
| "Fake views ka paisa?" | Sirf verified views pe payout. Fraud flags brand ko bhi dikhte hain (engagement %, spike sparkline). 7 din hold |
| "ROI kya hai?" | **Effective CPM** headline KPI hai. Campaign banate waqt live panel: "₹X = Y guaranteed views" |
| "Ek viral clip poora budget kha jaaye" | **Max payout per clip** aur min-views threshold. Wizard batata hai "kam se kam N clips me budget khatam hoga" |
| "Brand ke against content" | Har clip pehle **approve** hoti hai. Rule chips (#ad, captions, no copyrighted music) |
| "Bacha paisa?" | **End & refund** button. Remaining escrow wallet me credit |
| "Review me time jaayega" | Dashboard pe review queue, ek click approve, preset reject reasons. Clipper ka account age, followers, engagement ek row me |
| Legal | Wizard ke last step pe copyright attestation + escrow terms. GST invoice billing me |

### 2c. Ops / Admin

Plan ke weekly KPIs (GMV, revenue, verified views, active clippers, fraud rate, **brand repeat rate**) seedhe console ke top pe hain. Tabs: Fraud flags → Clip review → Payouts (first-payout manual badge, KYC status) → Tracking cron.

## 3. Design system

- **Dark UI.** Clipper audience (Gen-Z, editors) ke liye familiar hai, aur thumbnails/video content isme ubhar ke aata hai.
- **Do accent colors, do roles:** lime `#c8f53c` = paisa / clipper, violet `#8b7bff` = creator/brand. Isse user ko hamesha pata rehta hai ki woh kis side pe hai.
- **Numbers:** tabular figures, Indian formatting (₹1,20,000, 16.6L, 1.2Cr).
- **Language:** Hinglish microcopy ("UPI me nikalo", "Budget bacha", "Review me"). Tech words jaise CPM, escrow wahi rehte hain jahan brand ko unki aadat hai.
- **Trust signals hamesha visible:** Funded badge, escrow total, hold countdown, reference IDs (RZPX_…) payouts pe.

## 4. Key flows (implemented)

1. **Clipper:** Landing → OTP login (role chuno) → Accounts connect (OAuth) → Campaigns filter → Campaign detail → checklist + link → Submit → Dashboard status → Approved → views → Hold → Wallet → UPI withdraw.
2. **Brand:** Landing → OTP → 4-step wizard (Basics, Content & rules, Budget with live estimate, Review & pay with attestation) → Campaign live → Review queue → Analytics (views, CPM, platform split) → Pause / End & refund.
3. **Ops:** Fraud flags clear/reject (reject = hold earning zabt) → Clip review → Payout approve (RazorpayX) → Tracking cron run.

## 5. Phase 2 UX backlog (plan ke hisaab se)

- Live graphs per clip aur view alerts. Auto-detect naye posts aur bulk submit
- Clipper level system, rating, portfolio. Invite-only campaigns
- In-app chat, Discord/Telegram community links
- Trending campaigns, featured placement (paid)
- Auto payouts after the first 2, GST invoices download, team accounts for brands
- Native Android app (5,000+ users ke baad)
