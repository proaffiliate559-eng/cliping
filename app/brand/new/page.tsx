"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, CreditCard, Plus, X } from "lucide-react";
import { useStoreMaybe } from "@/lib/store";
import { createCampaign } from "@/lib/engine";
import { compact, depositBreakdown, inr, MIN_BUDGET, viewsForBudget } from "@/lib/money";
import { Button, Card, Empty, Field, PLATFORM_LABEL, PlatformIcon, Skeleton, cn, inputCls } from "@/components/ui";
import type { Platform } from "@/lib/types";

const STEPS = ["Basics", "Content & rules", "Budget", "Review & pay"];
const RULE_SUGGESTIONS = ["Vertical 9:16, 15–60 sec", "Hindi/Hinglish captions zaroori", "Caption me #ad label (ASCI)", "Hamara handle tag karo", "Koi copyrighted music nahi", "Sirf diya gaya source use karo", "Brand/creator ka naam pehle 3 sec me"];
const CATS = ["Podcast", "Gaming", "Music", "App", "Finance", "Education", "Comedy", "D2C"];

export default function NewCampaign() {
  const s = useStoreMaybe();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [err, setErr] = useState<string | null>(null);
  const [f, setF] = useState({
    title: "", description: "", category: "Podcast", language: "Hindi",
    sources: [""], rules: ["Vertical 9:16, 15–60 sec", "Caption me #ad label (ASCI)"], platforms: ["instagram", "youtube"] as Platform[],
    budget: 25000, rate: 25, cap: 3000, minViews: 1000, days: 30,
  });
  const [attest, setAttest] = useState({ rights: false, terms: false });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));

  if (!s) return <Skeleton />;
  if (s.role !== "brand") return <div className="mx-auto max-w-6xl px-4 py-16"><Empty title="Campaign sirf creator/brand bana sakte hain" sub="Upar se role 'Creator/Brand' chuno." /></div>;

  const b = depositBreakdown(f.budget);
  const views = viewsForBudget(f.budget, f.rate);
  const minClips = f.cap ? Math.ceil(f.budget / f.cap) : null;

  const valid = [
    f.title.trim().length > 4,
    f.sources.some((x) => x.trim()) && f.platforms.length > 0,
    f.budget >= MIN_BUDGET && f.rate >= 10,
    attest.rights && attest.terms,
  ];

  const launch = () => {
    setErr(null);
    let newId = "";
    const e = s.act((db) => {
      const r = createCampaign(db, {
        brand_id: s.me.id, title: f.title, description: f.description, category: f.category, language: f.language,
        budget: f.budget, rate_per_1k: f.rate, max_payout_per_clip: f.cap || undefined, min_views_to_qualify: f.minViews,
        rules: f.rules, source_links: f.sources, platforms: f.platforms, duration_days: f.days,
      });
      newId = r.id;
      return r.db;
    });
    if (e) return setErr(e);
    s.toast(`Payment successful — campaign live! ${inr(b.total)} escrow me.`);
    router.push(`/brand/campaigns/${newId}`);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="font-display text-3xl font-bold">Naya campaign</h1>
      <ol className="mt-6 flex gap-2">
        {STEPS.map((t, i) => (
          <li key={t} className="flex-1">
            <button disabled={i > step && !valid.slice(0, i).every(Boolean)} onClick={() => setStep(i)} className="w-full text-left disabled:cursor-not-allowed">
              <div className={cn("h-1 rounded-full", i <= step ? "bg-brand" : "bg-surface-3")} />
              <div className={cn("mt-2 hidden text-xs sm:block", i === step ? "font-semibold text-fg" : "text-muted")}>{i + 1}. {t}</div>
            </button>
          </li>
        ))}
      </ol>
      <div className="mt-1 text-xs text-muted sm:hidden">Step {step + 1}/4 · {STEPS[step]}</div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="p-5 sm:p-6">
          {step === 0 && (
            <div className="space-y-5">
              <Field label="Campaign title" hint="Clippers ko pata chale kya clip karna hai">
                <input className={inputCls} value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="Ep. 120 — Kaise maine pehla crore kamaya" />
              </Field>
              <Field label="Brief" hint="Kaunse moments, kya tone, kya avoid karna hai">
                <textarea className={cn(inputCls, "h-28 py-2")} value={f.description} onChange={(e) => set("description", e.target.value)} placeholder="Strong opinions, funny moments aur founder stories best perform karte hain…" />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Category">
                  <select className={inputCls} value={f.category} onChange={(e) => set("category", e.target.value)}>{CATS.map((c) => <option key={c}>{c}</option>)}</select>
                </Field>
                <Field label="Language">
                  <select className={inputCls} value={f.language} onChange={(e) => set("language", e.target.value)}>{["Hindi", "Hinglish", "English", "Tamil", "Telugu", "Marathi", "Bengali"].map((c) => <option key={c}>{c}</option>)}</select>
                </Field>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-6">
              <div>
                <div className="text-sm font-medium">Source videos</div>
                <div className="mt-2 space-y-2">
                  {f.sources.map((src, i) => (
                    <div key={i} className="flex gap-2">
                      <input className={inputCls} value={src} placeholder="YouTube / Google Drive link" onChange={(e) => set("sources", f.sources.map((x, j) => (j === i ? e.target.value : x)))} />
                      {f.sources.length > 1 && <button className="px-2 text-muted hover:text-bad" onClick={() => set("sources", f.sources.filter((_, j) => j !== i))} aria-label="Remove"><X className="size-4" /></button>}
                    </div>
                  ))}
                  <button className="flex items-center gap-1 text-xs text-brand" onClick={() => set("sources", [...f.sources, ""])}><Plus className="size-3.5" /> Aur link</button>
                </div>
              </div>
              <div>
                <div className="text-sm font-medium">Platforms</div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {(["instagram", "youtube", "tiktok"] as Platform[]).map((p) => {
                    const on = f.platforms.includes(p);
                    return (
                      <button key={p} onClick={() => set("platforms", on ? f.platforms.filter((x) => x !== p) : [...f.platforms, p])} className={cn("flex items-center justify-center gap-2 rounded-xl border py-3 text-sm", on ? "border-brand bg-brand/10" : "border-line")}>
                        <PlatformIcon p={p} /> {PLATFORM_LABEL[p]}
                      </button>
                    );
                  })}
                </div>
                {f.platforms.includes("tiktok") && <p className="mt-2 text-xs text-warn">TikTok India me banned hai — sirf international clippers.</p>}
              </div>
              <div>
                <div className="text-sm font-medium">Rules</div>
                <div className="mt-2 space-y-2">
                  {f.rules.map((r, i) => (
                    <div key={i} className="flex items-center gap-2 rounded-xl bg-bg px-3 py-2 text-sm">
                      <Check className="size-4 text-brand" />
                      <input className="flex-1 bg-transparent outline-none" value={r} onChange={(e) => set("rules", f.rules.map((x, j) => (j === i ? e.target.value : x)))} />
                      <button className="text-muted hover:text-bad" onClick={() => set("rules", f.rules.filter((_, j) => j !== i))} aria-label="Remove rule"><X className="size-4" /></button>
                    </div>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {RULE_SUGGESTIONS.filter((r) => !f.rules.includes(r)).map((r) => (
                    <button key={r} onClick={() => set("rules", [...f.rules, r])} className="rounded-full border border-dashed border-line-2 px-2.5 py-1 text-xs text-muted hover:border-brand hover:text-brand">+ {r}</button>
                  ))}
                  <button onClick={() => set("rules", [...f.rules, ""])} className="rounded-full border border-dashed border-line-2 px-2.5 py-1 text-xs text-muted hover:text-fg">+ Apna rule</button>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Budget (clipper payout pool)" hint={`Minimum ${inr(MIN_BUDGET)}`}>
                  <input className={cn(inputCls, "tnum")} inputMode="numeric" value={f.budget} onChange={(e) => set("budget", +e.target.value.replace(/\D/g, ""))} />
                </Field>
                <Field label="Rate per 1,000 views (₹)" hint="₹20–40 Hindi market me competitive">
                  <input className={cn(inputCls, "tnum")} inputMode="numeric" value={f.rate} onChange={(e) => set("rate", +e.target.value.replace(/\D/g, ""))} />
                </Field>
                <Field label="Max payout per clip (₹)" hint="Ek viral clip poora budget na kha jaaye. 0 = no cap">
                  <input className={cn(inputCls, "tnum")} inputMode="numeric" value={f.cap} onChange={(e) => set("cap", +e.target.value.replace(/\D/g, ""))} />
                </Field>
                <Field label="Payout shuru kitne views pe" hint="Bahut chhote clips filter karne ke liye">
                  <input className={cn(inputCls, "tnum")} inputMode="numeric" value={f.minViews} onChange={(e) => set("minViews", +e.target.value.replace(/\D/g, ""))} />
                </Field>
              </div>
              <Field label={`Duration: ${f.days} din`}>
                <input type="range" min={7} max={90} value={f.days} onChange={(e) => set("days", +e.target.value)} className="accent-[var(--color-brand)]" />
              </Field>
              <div className="rounded-xl bg-brand/10 p-4 text-sm">
                <b>Tip:</b> Zyada rate = zyada aur better clippers. Pehle campaign me ₹25–35/1K se shuru karo, results dekh ke agla campaign tune karo.
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="font-semibold">{f.title}</h2>
              <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
                {[
                  ["Category", `${f.category} · ${f.language}`],
                  ["Platforms", f.platforms.map((p) => PLATFORM_LABEL[p]).join(", ")],
                  ["Rate", `₹${f.rate}/1K`],
                  ["Max / clip", f.cap ? inr(f.cap) : "No cap"],
                  ["Duration", `${f.days} din`],
                  ["Rules", `${f.rules.filter(Boolean).length} rules`],
                ].map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-bg p-3"><dt className="text-xs text-muted">{k}</dt><dd className="mt-0.5 font-medium">{v}</dd></div>
                ))}
              </dl>
              <div className="space-y-3 rounded-xl border border-line p-4">
                <label className="flex cursor-pointer gap-3 text-sm">
                  <input type="checkbox" checked={attest.rights} onChange={(e) => setAttest((a) => ({ ...a, rights: e.target.checked }))} className="mt-0.5 accent-[var(--color-brand)]" />
                  <span>Main confirm karta/karti hoon ki source videos ke clips banwane ka <b>poora haq mere paas hai</b> (copyright).</span>
                </label>
                <label className="flex cursor-pointer gap-3 text-sm">
                  <input type="checkbox" checked={attest.terms} onChange={(e) => setAttest((a) => ({ ...a, terms: e.target.checked }))} className="mt-0.5 accent-[var(--color-brand)]" />
                  <span>Main samajhta/samajhti hoon ki budget escrow me rahega, sirf verified views pe release hoga, aur bacha budget refund/credit hoga.</span>
                </label>
              </div>
              {err && <div className="rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad">{err}</div>}
            </div>
          )}

          <div className="mt-8 flex justify-between border-t border-line pt-5">
            <Button variant="ghost" onClick={() => setStep((x) => x - 1)} disabled={step === 0}><ArrowLeft className="size-4" /> Back</Button>
            {step < 3 ? (
              <Button variant="brand" disabled={!valid[step]} onClick={() => setStep((x) => x + 1)}>Aage <ArrowRight className="size-4" /></Button>
            ) : (
              <Button variant="brand" disabled={!valid[3]} onClick={launch}><CreditCard className="size-4" /> {inr(b.total)} pay karke launch</Button>
            )}
          </div>
        </Card>

        {/* Live estimate — har step pe brand ko ROI dikhe */}
        <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
          <Card className="p-5">
            <div className="text-xs text-muted">Guaranteed verified views</div>
            <div className="font-display tnum text-4xl font-bold text-brand">{compact(views)}</div>
            <div className="mt-1 text-xs text-muted">{inr(f.budget)} ÷ ₹{f.rate} × 1,000</div>
            {minClips && <div className="mt-3 rounded-lg bg-bg px-3 py-2 text-xs text-muted">Cap ki wajah se kam se kam <b className="text-fg">{minClips} clips</b> me budget khatam hoga — reach zyada accounts me spread hogi.</div>}
            <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Payout pool</dt><dd className="tnum">{inr(b.budget)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Platform fee 15%</dt><dd className="tnum">{inr(b.fee)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">GST 18% (fee pe)</dt><dd className="tnum">{inr(b.gst)}</dd></div>
              <div className="flex justify-between border-t border-line pt-2 font-semibold"><dt>Total</dt><dd className="tnum">{inr(b.total)}</dd></div>
            </dl>
          </Card>
          <p className="px-1 text-xs text-muted">Razorpay se UPI, card ya netbanking. GST invoice automatically.</p>
        </div>
      </div>
    </div>
  );
}
