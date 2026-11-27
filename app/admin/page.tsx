"use client";
import { useMemo, useState } from "react";
import { Activity, AlertTriangle, Banknote, Check, Inbox, Play, ShieldAlert, X } from "lucide-react";
import { useStoreMaybe } from "@/lib/store";
import { decidePayout, resolveFlags, reviewSubmission, runTrackingTick } from "@/lib/engine";
import { compact, inr, timeAgo } from "@/lib/money";
import { ReviewRow } from "@/components/review-row";
import { Avatar, Badge, Button, Card, Empty, Skeleton, Stat, cn } from "@/components/ui";

type Tab = "flags" | "review" | "payouts" | "engine";

export default function Admin() {
  const s = useStoreMaybe();
  const [tab, setTab] = useState<Tab>("flags");
  const [log, setLog] = useState<string[]>([]);

  const k = useMemo(() => {
    if (!s) return null;
    const db = s.db;
    const fees = db.transactions.filter((t) => t.type === "fee").reduce((a, t) => a + t.amount, 0);
    const gmv = db.campaigns.reduce((a, c) => a + c.budget, 0);
    const approvedViews = db.submissions.filter((x) => x.status === "approved").reduce((a, x) => a + x.views, 0);
    const badViews = db.submissions.filter((x) => x.status === "flagged" || x.reject_reason?.includes("Fake")).reduce((a, x) => a + x.views, 0);
    const active = new Set(db.submissions.filter((x) => Date.now() - new Date(x.created_at).getTime() < 30 * 86400000).map((x) => x.clipper_id)).size;
    const brandCampaigns = new Map<string, number>();
    db.campaigns.forEach((c) => brandCampaigns.set(c.brand_id, (brandCampaigns.get(c.brand_id) ?? 0) + 1));
    const repeat = [...brandCampaigns.values()].filter((n) => n > 1).length / Math.max(1, brandCampaigns.size);
    const flagged = db.submissions.filter((x) => x.status === "flagged");
    const pending = db.submissions.filter((x) => x.status === "pending");
    const payouts = db.payouts.filter((p) => p.status === "requested");
    return { fees, gmv, approvedViews, fraudRate: badViews / Math.max(1, approvedViews + badViews), active, repeat, flagged, pending, payouts, live: db.campaigns.filter((c) => c.status === "live").length };
  }, [s]);

  if (!s || !k) return <Skeleton />;
  if (s.role !== "admin") return <div className="mx-auto max-w-6xl px-4 py-16"><Empty title="Ops console sirf admin ke liye" sub="Upar se role 'admin' chuno." action={<button className="text-accent" onClick={() => s.setRole("admin")}>Admin banke dekho</button>} /></div>;

  const tabs: { id: Tab; label: string; n?: number; I: typeof Inbox }[] = [
    { id: "flags", label: "Fraud flags", n: k.flagged.length, I: ShieldAlert },
    { id: "review", label: "Clip review", n: k.pending.length, I: Inbox },
    { id: "payouts", label: "Payouts", n: k.payouts.length, I: Banknote },
    { id: "engine", label: "Tracking cron", I: Activity },
  ];

  const tick = () => {
    let lines: string[] = [];
    s.act((db) => { const r = runTrackingTick(db); lines = r.log; return r.db; });
    setLog((l) => [`— ${new Date().toLocaleTimeString("en-IN")} · tick chala (${lines.length} updates)`, ...lines, ...l].slice(0, 80));
    s.toast("Views refresh ho gaye");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="font-display text-3xl font-bold">Ops console</h1>
      <p className="mt-1 text-muted">Har hafte ye numbers dekho. Sabse important: brand repeat rate.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <Stat label="GMV (total budget)" value={inr(k.gmv)} sub={`${k.live} live campaigns`} />
        <Stat label="Platform revenue" value={inr(k.fees)} tone="accent" sub="fee + GST" />
        <Stat label="Verified views" value={compact(k.approvedViews)} />
        <Stat label="Active clippers" value={k.active} sub="last 30 din" />
        <Stat label="Fraud rate" value={`${(k.fraudRate * 100).toFixed(1)}%`} tone="warn" sub="flagged views" />
        <Stat label="Brand repeat" value={`${Math.round(k.repeat * 100)}%`} tone="brand" sub="Gate: 40%+" />
      </div>

      <div className="mt-8 flex gap-1 overflow-x-auto">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={cn("flex items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium", tab === t.id ? "bg-surface-3 text-fg" : "text-muted hover:text-fg")}>
            <t.I className="size-4" /> {t.label} {t.n !== undefined && <span className={cn("rounded-full px-1.5 text-xs", t.n ? "bg-warn/20 text-warn" : "bg-surface-2")}>{t.n}</span>}
          </button>
        ))}
      </div>

      <Card className="mt-4">
        {tab === "flags" && (
          <div className="divide-y divide-line">
            {k.flagged.length === 0 && <div className="p-10 text-center text-sm text-muted">Koi open fraud flag nahi ✅</div>}
            {k.flagged.map((x) => (
              <div key={x.id}>
                <ReviewRow sub={x} db={s.db} showCampaign />
                <div className="flex flex-wrap items-center gap-2 px-4 pb-4">
                  <span className="text-xs text-muted">Payout hold me. Faisla:</span>
                  <div className="ml-auto flex gap-2">
                    <Button sz="sm" variant="danger" onClick={() => { s.act((db) => resolveFlags(db, x.id, "rejected")); s.toast("Rejected — hold earning zabt"); }}><X className="size-3.5" /> Fake — reject & zabt</Button>
                    <Button sz="sm" variant="ok" onClick={() => { s.act((db) => resolveFlags(db, x.id, "cleared")); s.toast("Cleared — ab normal tracking"); }}><Check className="size-3.5" /> Genuine — clear</Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "review" && (
          <div className="divide-y divide-line">
            {k.pending.length === 0 && <div className="p-10 text-center text-sm text-muted">Review queue khaali</div>}
            {k.pending.map((x) => (
              <ReviewRow key={x.id} sub={x} db={s.db} showCampaign onDecide={(ok, r) => { s.act((db) => reviewSubmission(db, x.id, ok, r)); s.toast(ok ? "Approved" : "Rejected"); }} />
            ))}
          </div>
        )}

        {tab === "payouts" && (
          <div className="divide-y divide-line">
            {s.db.payouts.length === 0 && <div className="p-10 text-center text-sm text-muted">Koi payout nahi</div>}
            {[...s.db.payouts].sort((a, b) => Number(b.status === "requested") - Number(a.status === "requested") || b.created_at.localeCompare(a.created_at)).map((p) => {
              const u = s.db.users.find((x) => x.id === p.clipper_id)!;
              return (
                <div key={p.id} className="flex flex-wrap items-center gap-3 p-4">
                  <Avatar text={u.avatar} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-sm font-medium">{u.name} {p.first_payout && p.status === "requested" && <Badge tone="warn"><AlertTriangle className="size-3" /> First payout — manual</Badge>} <Badge tone={u.kyc_status === "verified" ? "ok" : "bad"}>KYC {u.kyc_status}</Badge></div>
                    <div className="text-xs text-muted">{p.method} · {timeAgo(p.created_at)}{p.reference_id && ` · ${p.reference_id}`}</div>
                  </div>
                  <div className="tnum font-display text-lg font-bold">{inr(p.amount)}</div>
                  {p.status === "requested" ? (
                    <div className="flex gap-2">
                      <Button sz="sm" variant="danger" onClick={() => s.act((db) => decidePayout(db, p.id, false))}>Reject</Button>
                      <Button sz="sm" onClick={() => { s.act((db) => decidePayout(db, p.id, true)); s.toast("RazorpayX payout bheja"); }}>Approve & pay</Button>
                    </div>
                  ) : (
                    <Badge tone={p.status === "paid" ? "ok" : "bad"}>{p.status}</Badge>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {tab === "engine" && (
          <div className="p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="font-semibold">View tracking job</h2>
                <p className="text-sm text-muted">Production me Supabase cron har 6–12 ghante chalayega: API se views → snapshot save → fraud rules → held earning → budget khatam to auto-complete.</p>
              </div>
              <Button onClick={tick}><Play className="size-4" /> Abhi chalao</Button>
            </div>
            <pre className="mt-5 max-h-96 overflow-auto rounded-xl bg-bg p-4 font-mono text-xs leading-relaxed text-muted">
              {log.length ? log.join("\n") : "Log khaali — 'Abhi chalao' dabao."}
            </pre>
          </div>
        )}
      </Card>
    </div>
  );
}
