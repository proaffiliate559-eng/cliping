"use client";
import { use, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Pause, Play, Square } from "lucide-react";
import { useStoreMaybe } from "@/lib/store";
import { campaignStats, endCampaign, reviewSubmission, setCampaignStatus, viewsSeries } from "@/lib/engine";
import { compact, daysLeft, inr, viewsForBudget } from "@/lib/money";
import { AreaChart } from "@/components/charts";
import { ReviewRow } from "@/components/review-row";
import { Badge, Button, Card, Empty, LinkButton, PLATFORM_LABEL, PlatformIcon, Progress, Skeleton, Stat, cn } from "@/components/ui";

type Tab = "review" | "approved" | "rejected";

export default function BrandCampaign({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const s = useStoreMaybe();
  const [tab, setTab] = useState<Tab>("review");
  const c = s?.db.campaigns.find((x) => x.id === id);
  const st = useMemo(() => (s && c ? campaignStats(s.db, c.id) : null), [s, c]);
  const series = useMemo(() => (s && st ? viewsSeries(s.db, st.approved.map((x) => x.id)) : []), [s, st]);

  if (!s) return <Skeleton />;
  if (!c || !st) return <div className="mx-auto max-w-6xl px-4 py-16"><Empty title="Campaign nahi mila" /></div>;
  if (s.role !== "brand" || c.brand_id !== s.me.id) return <div className="mx-auto max-w-6xl px-4 py-16"><Empty title="Sirf campaign owner dekh sakta hai" action={<LinkButton href={`/campaigns/${c.id}`} variant="outline">Public page dekho</LinkButton>} /></div>;

  const cpm = st.views ? (c.spent / st.views) * 1000 : c.rate_per_1k;
  const remaining = c.budget - c.spent;
  const review = st.subs.filter((x) => x.status === "pending" || x.status === "flagged");
  const lists: Record<Tab, typeof st.subs> = {
    review,
    approved: [...st.approved].sort((a, b) => b.views - a.views),
    rejected: st.subs.filter((x) => x.status === "rejected"),
  };
  const byPlatform = c.platforms.map((p) => ({ p, views: st.approved.filter((x) => x.platform === p).reduce((a, x) => a + x.views, 0) }));
  const maxP = Math.max(1, ...byPlatform.map((b) => b.views));

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link href="/brand" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-fg"><ArrowLeft className="size-4" /> Dashboard</Link>
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="flex items-center gap-4">
          <span className={cn("size-14 shrink-0 rounded-2xl", `thumb-${c.thumb}`)} />
          <div>
            <h1 className="font-display text-2xl font-bold">{c.title}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
              <Badge tone={c.status === "live" ? "ok" : c.status === "paused" ? "warn" : "neutral"}>{c.status}</Badge>
              ₹{c.rate_per_1k}/1K · {c.status === "live" ? `${daysLeft(c.end_date)} din baaki` : "—"}
            </div>
          </div>
        </div>
        {c.status !== "completed" && (
          <div className="flex gap-2">
            {c.status === "live" ? (
              <Button variant="outline" onClick={() => { s.act((db) => setCampaignStatus(db, c.id, "paused")); s.toast("Campaign pause — naye submissions band"); }}><Pause className="size-4" /> Pause</Button>
            ) : (
              <Button variant="outline" onClick={() => s.act((db) => setCampaignStatus(db, c.id, "live"))}><Play className="size-4" /> Resume</Button>
            )}
            <Button variant="danger" onClick={() => { if (confirm(`Campaign band karein? ${inr(remaining)} wallet me refund hoga.`)) { s.act((db) => endCampaign(db, c.id)); s.toast("Campaign band — bacha budget refund"); } }}><Square className="size-4" /> End & refund</Button>
          </div>
        )}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Verified views" value={compact(st.views)} tone="brand" sub={`${st.approved.length} clips · ${st.clippers} clippers`} />
        <Stat label="Spent" value={inr(c.spent)} sub={<Progress value={(c.spent / c.budget) * 100} tone="brand" className="mt-1" />} />
        <Stat label="Effective CPM" value={`₹${cpm.toFixed(1)}`} sub={c.max_payout_per_clip ? `Cap ${inr(c.max_payout_per_clip)}/clip se kam` : "per 1K views"} />
        <Stat label="Aur kitne views" value={compact(viewsForBudget(remaining, c.rate_per_1k))} sub={`${inr(remaining)} escrow me`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card className="p-5">
          <h2 className="font-semibold">Views growth</h2>
          <div className="mt-4"><AreaChart data={series} color="var(--color-brand)" /></div>
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold">Platform split</h2>
          <div className="mt-4 space-y-4">
            {byPlatform.map((b) => (
              <div key={b.p}>
                <div className="flex items-center justify-between text-sm"><span className="flex items-center gap-2"><PlatformIcon p={b.p} />{PLATFORM_LABEL[b.p]}</span><span className="tnum">{compact(b.views)}</span></div>
                <Progress value={(b.views / maxP) * 100} tone="brand" className="mt-1.5" />
              </div>
            ))}
          </div>
          <div className="mt-6 border-t border-line pt-4 text-xs text-muted">
            <div className="flex justify-between"><span>Rejected</span><span>{st.rejected}</span></div>
            <div className="mt-1 flex justify-between"><span>Fraud check</span><span className="text-bad">{st.flagged}</span></div>
          </div>
        </Card>
      </div>

      <Card className="mt-6">
        <div className="flex gap-1 border-b border-line p-2">
          {(["review", "approved", "rejected"] as Tab[]).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={cn("rounded-lg px-3 py-2 text-sm font-medium", tab === t ? "bg-surface-3" : "text-muted")}>
              {t === "review" ? "Review karo" : t === "approved" ? "Live clips" : "Rejected"} <span className="text-xs opacity-60">{lists[t].length}</span>
            </button>
          ))}
        </div>
        <div className="divide-y divide-line">
          {lists[tab].length === 0 && <div className="p-8 text-center text-sm text-muted">{tab === "review" ? "Sab review ho gaya ✅" : "Kuch nahi"}</div>}
          {lists[tab].map((x) => (
            <ReviewRow
              key={x.id}
              sub={x}
              db={s.db}
              onDecide={x.status === "pending" ? (ok, r) => { s.act((db) => reviewSubmission(db, x.id, ok, r)); s.toast(ok ? "Approved" : "Rejected"); } : undefined}
            />
          ))}
        </div>
        {tab === "review" && review.some((x) => x.status === "flagged") && <div className="border-t border-line px-4 py-3 text-xs text-muted">Fraud-flagged clips ka faisla ops team karti hai — inka payout tab tak hold me hai.</div>}
      </Card>
    </div>
  );
}
