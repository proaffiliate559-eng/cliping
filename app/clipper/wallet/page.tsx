"use client";
import { useMemo, useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Clock, Info, ShieldCheck } from "lucide-react";
import { useStoreMaybe } from "@/lib/store";
import { clipperWallet, requestWithdraw } from "@/lib/engine";
import { HOLD_DAYS, MIN_WITHDRAW, inr, timeAgo } from "@/lib/money";
import { Badge, Button, Card, Empty, Field, Skeleton, cn, inputCls } from "@/components/ui";

export default function WalletPage() {
  const s = useStoreMaybe();
  const [amt, setAmt] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "earning" | "withdrawal">("all");

  const data = useMemo(() => {
    if (!s) return null;
    const w = clipperWallet(s.db, s.me.id);
    const tx = s.db.transactions.filter((t) => t.user_id === s.me.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const payouts = s.db.payouts.filter((p) => p.clipper_id === s.me.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
    return { w, tx, payouts };
  }, [s]);

  if (!s || !data) return <Skeleton />;
  if (s.role !== "clipper") return <div className="mx-auto max-w-6xl px-4 py-16"><Empty title="Wallet clippers ke liye hai" sub="Upar se role 'clipper' chuno." /></div>;
  const { w, tx, payouts } = data;
  const now = Date.now();
  const list = tx.filter((t) => filter === "all" || (filter === "earning" ? t.type === "earning" || t.type === "referral_bonus" : t.type === "withdrawal"));

  const withdraw = () => {
    setErr(null);
    const n = Math.floor(+amt);
    const e = s.act((db) => requestWithdraw(db, s.me.id, n));
    if (e) return setErr(e);
    setAmt("");
    s.toast(`${inr(n)} withdrawal request bhej di. 24 ghante me UPI me.`);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-display text-3xl font-bold">Wallet</h1>

      {/* Money pipeline — clipper ko dikhe ki paisa kahan atka hai */}
      <Card className="mt-6 overflow-hidden">
        <div className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="p-5">
            <div className="flex items-center gap-1.5 text-xs text-muted"><Clock className="size-3.5" /> Hold me ({HOLD_DAYS} din)</div>
            <div className="font-display tnum mt-1 text-2xl font-bold text-warn">{inr(w.onHold, { decimals: true })}</div>
            <div className="mt-1 text-xs text-muted">Bot views ko pakadne ke liye. {w.nextRelease && `Agla unlock ${new Date(w.nextRelease).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}</div>
          </div>
          <div className="bg-accent/5 p-5">
            <div className="text-xs text-muted">Available</div>
            <div className="font-display tnum mt-1 text-2xl font-bold text-accent">{inr(w.available, { decimals: true })}</div>
            <div className="mt-1 text-xs text-muted">Abhi withdraw kar sakte ho</div>
          </div>
          <div className="p-5">
            <div className="text-xs text-muted">Total withdraw kiya</div>
            <div className="font-display tnum mt-1 text-2xl font-bold">{inr(w.withdrawn)}</div>
            <div className="mt-1 text-xs text-muted">Lifetime kamaai {inr(w.lifetime)}</div>
          </div>
        </div>
      </Card>

      <div className="mt-6 grid gap-6 lg:grid-cols-[360px_1fr]">
        <div className="space-y-4">
          <Card className="p-5">
            <h2 className="font-semibold">UPI me withdraw</h2>
            <div className="mt-4 space-y-3">
              <Field label="Amount" hint={`Minimum ${inr(MIN_WITHDRAW)} · Available ${inr(w.available)}`}>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">₹</span>
                  <input className={cn(inputCls, "tnum pl-7 text-lg")} inputMode="numeric" value={amt} onChange={(e) => setAmt(e.target.value.replace(/\D/g, ""))} placeholder="0" />
                </div>
              </Field>
              <div className="flex gap-2">
                {[500, 1000].map((v) => <button key={v} className="rounded-lg border border-line px-3 py-1 text-xs hover:border-line-2" onClick={() => setAmt(String(v))}>{inr(v)}</button>)}
                <button className="rounded-lg border border-line px-3 py-1 text-xs hover:border-line-2" onClick={() => setAmt(String(Math.floor(w.available)))}>Poora</button>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-bg px-3 py-2.5 text-sm">
                <span className="text-muted">Bhejenge</span>
                <span className="font-mono">{s.me.upi ?? "UPI add karo"}</span>
              </div>
              {err && <div className="rounded-lg bg-bad/10 px-3 py-2 text-xs text-bad">{err}</div>}
              <Button className="w-full" disabled={!amt} onClick={withdraw}>Withdraw request</Button>
              <p className="flex gap-1.5 text-xs text-muted"><Info className="mt-0.5 size-3.5 shrink-0" /> Pehle 2 payouts team manually check karti hai (24 ghante). Uske baad fast payout. TDS rules lagu ho sakte hain — PAN ke saath.</p>
            </div>
          </Card>
          <Card className="p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">KYC</h2>
              <Badge tone={s.me.kyc_status === "verified" ? "ok" : "warn"}><ShieldCheck className="size-3" /> {s.me.kyc_status === "verified" ? "Verified" : "Pending"}</Badge>
            </div>
            <dl className="mt-3 space-y-1.5 text-sm">
              <div className="flex justify-between"><dt className="text-muted">PAN</dt><dd className="font-mono">{s.me.pan ? s.me.pan.slice(0, 2) + "•••••" + s.me.pan.slice(-3) : "—"}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">UPI</dt><dd className="font-mono">{s.me.upi ?? "—"}</dd></div>
            </dl>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="font-semibold">Payouts</h2>
            <div className="mt-3 divide-y divide-line">
              {payouts.length === 0 && <p className="py-4 text-sm text-muted">Abhi tak koi payout nahi.</p>}
              {payouts.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                  <div>
                    <div className="tnum font-semibold">{inr(p.amount)}</div>
                    <div className="text-xs text-muted">{p.method} · {timeAgo(p.created_at)}</div>
                  </div>
                  <div className="text-right">
                    <Badge tone={p.status === "paid" ? "ok" : p.status === "rejected" ? "bad" : "warn"}>{p.status === "paid" ? "Paid" : p.status === "rejected" ? "Rejected" : "Processing"}</Badge>
                    {p.reference_id && <div className="mt-1 font-mono text-[11px] text-dim">{p.reference_id}</div>}
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">Saare transactions</h2>
              <div className="flex gap-1">
                {(["all", "earning", "withdrawal"] as const).map((f) => (
                  <button key={f} onClick={() => setFilter(f)} className={cn("rounded-full px-3 py-1 text-xs", filter === f ? "bg-surface-3 text-fg" : "text-muted")}>{f === "all" ? "Sab" : f === "earning" ? "Kamaai" : "Withdraw"}</button>
                ))}
              </div>
            </div>
            <div className="mt-3 divide-y divide-line">
              {list.map((t) => {
                const out = t.type === "withdrawal";
                const held = t.release_at && new Date(t.release_at).getTime() > now;
                return (
                  <div key={t.id} className="flex items-center gap-3 py-3">
                    <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", out ? "bg-surface-3 text-muted" : "bg-accent/10 text-accent")}>{out ? <ArrowUpRight className="size-4" /> : <ArrowDownLeft className="size-4" />}</span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm">{t.note}</div>
                      <div className="text-xs text-muted">{timeAgo(t.created_at)}{held && ` · unlock ${new Date(t.release_at!).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}</div>
                    </div>
                    <div className="text-right">
                      <div className={cn("tnum text-sm font-semibold", out ? "" : "text-accent")}>{out ? "−" : "+"}{inr(t.amount, { decimals: true })}</div>
                      {held && <Badge tone="warn">Hold</Badge>}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
