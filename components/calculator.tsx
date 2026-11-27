"use client";
import { useState } from "react";
import { compact, depositBreakdown, inr, viewsForBudget, earningForViews } from "@/lib/money";
import { cn } from "./ui";

export function Calculator() {
  const [mode, setMode] = useState<"brand" | "clipper">("brand");
  const [budget, setBudget] = useState(50000);
  const [rate, setRate] = useState(30);
  const [views, setViews] = useState(200000);
  const [clips, setClips] = useState(8);
  const b = depositBreakdown(budget);
  const totalViews = viewsForBudget(budget, rate);

  return (
    <div className="rounded-3xl border border-line bg-surface p-5 sm:p-8">
      <div className="mb-6 inline-flex rounded-xl border border-line bg-bg p-1">
        {(["brand", "clipper"] as const).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={cn("rounded-lg px-4 py-2 text-sm font-semibold transition", mode === m ? (m === "brand" ? "bg-brand text-white" : "bg-accent text-accent-ink") : "text-muted")}
          >
            {m === "brand" ? "Creator / Brand" : "Clipper"}
          </button>
        ))}
      </div>

      {mode === "brand" ? (
        <div className="grid gap-8 md:grid-cols-2">
          <div className="space-y-6">
            <Slider label="Campaign budget" value={budget} min={5000} max={500000} step={5000} onChange={setBudget} fmt={inr} />
            <Slider label="Rate per 1,000 views" value={rate} min={10} max={100} step={1} onChange={setRate} fmt={(v) => `₹${v}`} />
            <p className="text-xs text-muted">Hindi/Hinglish clipping market me ₹15–50 per 1K common range hai. Zyada rate = zyada clippers.</p>
          </div>
          <div className="rounded-2xl bg-bg p-5">
            <div className="text-sm text-muted">Guaranteed verified views</div>
            <div className="font-display tnum text-5xl font-bold text-brand">{compact(totalViews)}</div>
            <div className="mt-1 text-xs text-muted">Effective CPM ₹{rate} — sirf asli, fraud-checked views ka paisa</div>
            <div className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
              <Row k="Clipper payout pool (escrow)" v={inr(b.budget)} />
              <Row k="Platform fee (15%)" v={inr(b.fee)} />
              <Row k="GST on fee (18%)" v={inr(b.gst)} />
              <Row k="Aaj deposit" v={inr(b.total)} strong />
            </div>
            <p className="mt-3 text-xs text-muted">Budget bacha to refund ya agle campaign me credit.</p>
          </div>
        </div>
      ) : (
        <div className="grid gap-8 md:grid-cols-2">
          <div className="space-y-6">
            <Slider label="Ek clip pe average views" value={views} min={5000} max={2000000} step={5000} onChange={setViews} fmt={compact} />
            <Slider label="Mahine me clips" value={clips} min={1} max={60} step={1} onChange={setClips} fmt={(v) => String(v)} />
            <Slider label="Campaign rate per 1K" value={rate} min={10} max={100} step={1} onChange={setRate} fmt={(v) => `₹${v}`} />
          </div>
          <div className="rounded-2xl bg-bg p-5">
            <div className="text-sm text-muted">Andaazit mahine ki kamaai</div>
            <div className="font-display tnum text-5xl font-bold text-accent">{inr(earningForViews(views * clips, rate))}</div>
            <div className="mt-1 text-xs text-muted">Ek clip = {inr(earningForViews(views, rate))}</div>
            <div className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
              <Row k="Payment kab" v="7 din hold ke baad" />
              <Row k="Minimum withdraw" v="₹200" />
              <Row k="Kahan" v="UPI / bank" />
            </div>
            <p className="mt-3 text-xs text-muted">Ye sirf andaaza hai. Asli kamaai verified views pe depend karti hai.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-4", strong && "border-t border-line pt-2 font-semibold")}>
      <span className={strong ? "" : "text-muted"}>{k}</span>
      <span className="tnum">{v}</span>
    </div>
  );
}

function Slider({ label, value, min, max, step, onChange, fmt }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; fmt: (v: number) => string }) {
  return (
    <label className="block">
      <div className="mb-2 flex justify-between text-sm">
        <span className="text-muted">{label}</span>
        <span className="tnum font-semibold">{fmt(value)}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(+e.target.value)} className="w-full accent-[var(--color-accent)]" />
    </label>
  );
}
