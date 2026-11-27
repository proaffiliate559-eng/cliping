import Link from "next/link";
import { ArrowRight, BadgeCheck, Banknote, Clock, Eye, Lock, ShieldCheck, Sparkles, TrendingUp, Upload, Users, Zap } from "lucide-react";
import { Calculator } from "@/components/calculator";
import { PlatformIcon } from "@/components/ui";

export default function Landing() {
  return (
    <div className="overflow-x-hidden">
      {/* HERO */}
      <section className="relative">
        <div className="grid-bg pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-14 md:grid-cols-[1.1fr_0.9fr] md:pt-24">
          <div>
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
              <span className="size-1.5 rounded-full bg-accent" /> India ka Hindi + Hinglish clipping marketplace
            </div>
            <h1 className="font-display text-4xl font-bold leading-[1.05] sm:text-6xl">
              Clip banao.
              <br />
              Views lao.
              <br />
              <span className="text-accent">UPI me kamao.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg text-muted">
              Creators aur brands apne videos ke short clips banwate hain. Clippers ko <b className="text-fg">sirf asli, verified views</b> ka paisa milta hai —
              aur paisa campaign live hone se <b className="text-fg">pehle hi escrow me jama</b> hota hai.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/login?role=clipper" className="group flex items-center justify-between gap-6 rounded-2xl bg-accent px-5 py-4 text-accent-ink">
                <span>
                  <span className="block text-xs font-semibold opacity-70">Main clipper hoon</span>
                  <span className="text-lg font-bold">Kamaana shuru karo</span>
                </span>
                <ArrowRight className="size-5 transition group-hover:translate-x-1" />
              </Link>
              <Link href="/login?role=brand" className="group flex items-center justify-between gap-6 rounded-2xl border border-brand/40 bg-brand/10 px-5 py-4">
                <span>
                  <span className="block text-xs font-semibold text-brand">Main creator / brand hoon</span>
                  <span className="text-lg font-bold">Campaign launch karo</span>
                </span>
                <ArrowRight className="size-5 text-brand transition group-hover:translate-x-1" />
              </Link>
            </div>
            <div className="mt-6 flex items-center gap-4 text-xs text-muted">
              <span className="flex items-center gap-1.5"><PlatformIcon p="instagram" /> Reels</span>
              <span className="flex items-center gap-1.5"><PlatformIcon p="youtube" /> Shorts</span>
              <span className="flex items-center gap-1.5"><PlatformIcon p="tiktok" /> TikTok (intl.)</span>
            </div>
          </div>

          {/* Product preview */}
          <div className="relative mx-auto w-full max-w-sm">
            <div className="absolute -inset-8 rounded-[3rem] bg-accent/10 blur-3xl" />
            <div className="relative rounded-[2rem] border border-line-2 bg-surface p-4 shadow-2xl">
              <div className="thumb-violet relative h-40 overflow-hidden rounded-2xl p-4">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-semibold backdrop-blur">Podcast · Hindi</span>
                  <span className="flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-[11px] backdrop-blur"><Lock className="size-3" /> Escrow funded</span>
                </div>
                <div className="absolute bottom-4 left-4 right-4">
                  <div className="font-display text-lg font-bold leading-tight">Desi Gyaan Ep. 112 — Startup Failures</div>
                </div>
              </div>
              <div className="mt-4 flex items-end justify-between">
                <div>
                  <div className="text-xs text-muted">Rate</div>
                  <div className="font-display text-3xl font-bold text-accent">₹30<span className="text-base text-muted">/1K views</span></div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-muted">Budget bacha</div>
                  <div className="font-semibold">₹28,550 / ₹50K</div>
                </div>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-3"><div className="h-full w-[43%] rounded-full bg-accent" /></div>
              <div className="mt-4 space-y-2">
                {[
                  { h: "@aman.clips", v: "1.8L views", e: "+₹5,000", s: "ok" },
                  { h: "@riya.reels", v: "4.0L views", e: "+₹5,000", s: "ok" },
                  { h: "@viral_bot_99", v: "2.2L views", e: "Fraud check", s: "bad" },
                ].map((r) => (
                  <div key={r.h} className="flex items-center justify-between rounded-xl bg-bg px-3 py-2 text-sm">
                    <span className="flex items-center gap-2"><PlatformIcon p="instagram" className="size-4" />{r.h}</span>
                    <span className="text-xs text-muted">{r.v}</span>
                    <span className={r.s === "ok" ? "font-semibold text-accent" : "text-xs font-semibold text-bad"}>{r.e}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* WHO */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-3xl border border-brand/30 bg-gradient-to-b from-brand/10 to-transparent p-6 sm:p-8">
            <div className="text-sm font-semibold text-brand">Creators & Brands ke liye</div>
            <h2 className="font-display mt-2 text-3xl font-bold">Kam kharche me zyada reach</h2>
            <p className="mt-2 text-muted">Podcasters, YouTubers, streamers, apps, coaches, music labels.</p>
            <ul className="mt-6 space-y-4">
              {[
                [Eye, "Sirf verified views ka paisa", "Fake / bot views pe ek rupaya nahi. Har view API se track aur fraud-check hota hai."],
                [ShieldCheck, "Aap control me", "Har clip approve/reject karo. Max payout per clip set karo. Brand-safe rules."],
                [TrendingUp, "Live reach dashboard", "Views, CPM, top clippers aur spend — ek jagah."],
                [Banknote, "Bacha budget wapas", "Campaign khatam — remaining escrow refund ya agle campaign me credit."],
              ].map(([Icon, t, d]) => {
                const I = Icon as typeof Eye;
                return (
                  <li key={t as string} className="flex gap-3">
                    <I className="mt-0.5 size-5 shrink-0 text-brand" />
                    <div><div className="font-semibold">{t as string}</div><div className="text-sm text-muted">{d as string}</div></div>
                  </li>
                );
              })}
            </ul>
            <Link href="/login?role=brand" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white">Pehla campaign banao <ArrowRight className="size-4" /></Link>
          </div>
          <div className="rounded-3xl border border-accent/30 bg-gradient-to-b from-accent/10 to-transparent p-6 sm:p-8">
            <div className="text-sm font-semibold text-accent">Clippers ke liye</div>
            <h2 className="font-display mt-2 text-3xl font-bold">Ghar baithe editing se kamaai</h2>
            <p className="mt-2 text-muted">Students aur editors jinke paas IG, YT Shorts ya TikTok pages hain.</p>
            <ul className="mt-6 space-y-4">
              {[
                [Lock, "Paisa pehle se guaranteed", "Har campaign ka poora budget escrow me hota hai. Brand bhaag nahi sakta."],
                [Zap, "Followers kam? Koi baat nahi", "Pay per view — 500 followers wala bhi viral clip se kama sakta hai."],
                [Clock, "Clear payout timeline", "Views → earning → 7 din hold → UPI. Har step dikhta hai."],
                [BadgeCheck, "Reject hua to reason milega", "Kaunsa rule toota, kya theek karna hai — sab clearly."],
              ].map(([Icon, t, d]) => {
                const I = Icon as typeof Eye;
                return (
                  <li key={t as string} className="flex gap-3">
                    <I className="mt-0.5 size-5 shrink-0 text-accent" />
                    <div><div className="font-semibold">{t as string}</div><div className="text-sm text-muted">{d as string}</div></div>
                  </li>
                );
              })}
            </ul>
            <Link href="/campaigns" className="mt-8 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-accent-ink">Live campaigns dekho <ArrowRight className="size-4" /></Link>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="font-display text-3xl font-bold sm:text-4xl">Kaise kaam karta hai</h2>
        <p className="mt-2 max-w-xl text-muted">Paisa hamesha pehle aata hai, aur sirf fraud check paar karne wale views pe hi release hota hai.</p>
        <ol className="mt-10 grid gap-4 md:grid-cols-4">
          {[
            { n: "01", who: "Brand", c: "text-brand", t: "Budget escrow me", d: "Razorpay se budget + fee deposit. Rate per 1K views aur rules set.", I: Banknote },
            { n: "02", who: "Clipper", c: "text-accent", t: "Clip post + link submit", d: "Source video se clip banao, apne connected account pe post karo, link do.", I: Upload },
            { n: "03", who: "Platform", c: "text-fg", t: "Views verify", d: "Har 6–12 ghante API se views. Engagement, spike, duplicate aur account checks.", I: ShieldCheck },
            { n: "04", who: "Clipper", c: "text-accent", t: "7 din baad UPI", d: "Hold period ke baad earning withdraw. Budget khatam = campaign complete.", I: Banknote },
          ].map((s) => (
            <li key={s.n} className="relative rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-center justify-between">
                <span className="font-display text-sm text-dim">{s.n}</span>
                <span className={`text-xs font-semibold ${s.c}`}>{s.who}</span>
              </div>
              <s.I className={`mt-6 size-6 ${s.c}`} />
              <div className="mt-3 font-semibold">{s.t}</div>
              <div className="mt-1 text-sm text-muted">{s.d}</div>
            </li>
          ))}
        </ol>
      </section>

      {/* CALCULATOR */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="mb-8 flex flex-col gap-2">
          <h2 className="font-display text-3xl font-bold sm:text-4xl">Apna hisaab khud lagao</h2>
          <p className="text-muted">Example: ₹50,000 budget @ ₹30/1K = 16.6 lakh verified views.</p>
        </div>
        <Calculator />
      </section>

      {/* TRUST */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="rounded-3xl border border-line bg-surface p-6 sm:p-10">
          <div className="flex items-center gap-2 text-sm font-semibold text-accent"><ShieldCheck className="size-4" /> Trust hi asli product hai</div>
          <h2 className="font-display mt-2 text-3xl font-bold">Pehle din se fraud protection</h2>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ["30+ din purana account", "Naye ya khaali accounts automatically flag."],
              ["Engagement check", "Likes + comments 0.5% se kam = flag."],
              ["Spike detection", "Kuch ghanton me achanak lakhon views = review."],
              ["Duplicate clips", "Same clip alag accounts se — pakda jaata hai."],
              ["7 din hold period", "Bot views girte hain ya pakde jaate hain."],
              ["Manual first payouts", "Har clipper ke pehle 2 payouts ops approve karta hai."],
            ].map(([t, d], i) => (
              <div key={t} className="rounded-2xl bg-bg p-4">
                <div className="text-xs text-dim">Rule {i + 1}</div>
                <div className="mt-1 font-semibold">{t}</div>
                <div className="text-sm text-muted">{d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-16">
        <h2 className="font-display text-3xl font-bold">Sawaal-jawaab</h2>
        <div className="mt-6 divide-y divide-line rounded-2xl border border-line bg-surface">
          {[
            ["Clipper ko kitne followers chahiye?", "Koi minimum nahi, bas account 30 din purana ho aur kuch real followers hon. Paisa views pe milta hai, followers pe nahi."],
            ["Payment kab aur kaise milega?", "Verified views ki earning 7 din hold me rehti hai, phir 'Available' me aati hai. ₹200 se upar UPI ya bank me withdraw. PAN KYC zaroori hai."],
            ["Brand ka paisa safe kaise hai?", "Paisa sirf verified, fraud-checked views pe release hota hai. Aap har clip approve karte ho. Bacha budget refund."],
            ["Copyright ka kya?", "Brand likh ke confirm karta hai ki source video ke clips banwane ka haq uske paas hai. Clippers sirf approved source use karte hain."],
            ["Sponsored label lagana hai?", "Haan. ASCI guidelines ke hisaab se har clip pe #ad ya paid-partnership label zaroori hai."],
            ["Instagram views kaise track hote hain?", "Clipper apna Business/Creator account OAuth se connect karta hai. YouTube public API se. Backup: insights screenshot."],
          ].map(([q, a]) => (
            <details key={q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
                {q}
                <span className="text-muted transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-2 text-sm text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-24 pt-8">
        <div className="relative overflow-hidden rounded-3xl bg-accent p-8 text-accent-ink sm:p-12">
          <Sparkles className="absolute right-8 top-8 size-24 opacity-20" />
          <h2 className="font-display max-w-xl text-3xl font-bold sm:text-4xl">Pehla campaign hum free chalayenge.</h2>
          <p className="mt-2 max-w-lg opacity-80">Mid-size Hindi creators (1L–20L subscribers) ke liye launch offer. Asli numbers dekho, phir paisa lagao.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/login?role=brand" className="rounded-xl bg-accent-ink px-5 py-3 text-sm font-semibold text-accent">Creator / Brand signup</Link>
            <Link href="/login?role=clipper" className="flex items-center gap-2 rounded-xl border border-accent-ink/30 px-5 py-3 text-sm font-semibold"><Users className="size-4" /> Clipper community join karo</Link>
          </div>
        </div>
        <footer className="mt-10 flex flex-col justify-between gap-4 text-xs text-dim sm:flex-row">
          <span>© ClipKaro · Made for India · UPI payouts</span>
          <span className="flex gap-4"><span>Terms</span><span>Privacy (DPDP)</span><span>Refund policy</span><span>Brand content policy</span></span>
        </footer>
      </section>
    </div>
  );
}
