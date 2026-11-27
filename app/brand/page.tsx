"use client";
import { useMemo } from "react";
import Link from "next/link";
import { ArrowRight, Eye, IndianRupee, Inbox, Lock, Plus, TrendingDown } from "lucide-react";
import { useStoreMaybe } from "@/lib/store";
import { campaignStats, reviewSubmission, viewsSeries } from "@/lib/engine";
import { compact, daysLeft, inr, timeAgo } from "@/lib/money";
import { AreaChart } from "@/components/charts";
import { ReviewRow } from "@/components/review-row";
import { Badge, Card, Empty, LinkButton, PlatformIcon, Progress, Skeleton, Stat, cn } from "@/components/ui";

export default function BrandDashboard() {
  const s = useStoreMaybe();
  const data = useMemo(() => {
    if (!s || s.role !== "brand") return null;
    const camps = s.db.campaigns.filter((c) => c.brand_id === s.me.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const ids = new Set(camps.map((c) => c.id));
    const subs = s.db.submissions.filter((x) => ids.has(x.campaign_id));
    const approved = subs.filter((x) => x.status === "approved");
    const views = approved.reduce((a, x) => a + x.views, 0);
    const spent = camps.reduce((a, c) => a + c.spent, 0);
    const escrow = camps.filter((c) => c.status !== "completed").reduce((a, c) => a + c.budget - c.spent, 0);
    const queue = subs.filter((x) => x.status === "pending").sort((a, b) => a.created_at.localeCompare(b.created_at));
    const series = viewsSeries(s.db, approved.map((x) => x.id));
    const billing = s.db.transactions.filter((t) => t.user_id === s.me.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
    return { camps, views, spent, escrow, queue, series, billing, clips: approved.length };
  }, [s]);

  if (!s) return <Skeleton />;
  if (s.role !== "brand") return <div className="mx-auto max-w-6xl px-4 py-16"><Empty title="Ye creator/brand dashboard hai" sub="Upar se role 'Creator/Brand' chuno." action={<button className="text-brand" onClick={() => s.setRole("brand")}>Brand banke dekho</button>} /></div>;
  if (!data) return <Skeleton />;
  const { camps, views, spent, escrow, queue, series, billing, clips } = data;
  const cpm = views ? (spent / views) * 1000 : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="text-sm text-muted">{s.me.name}</div>
          <h1 className="font-display text-3xl font-bold">Reach dashboard</h1>
        </div>
        <LinkButton href="/brand/new" variant="brand"><Plus className="size-4" /> Naya campaign</LinkButton>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Verified views" icon={<Eye className="size-3.5" />} value={compact(views)} tone="brand" sub={`${clips} live clips`} />
        <Stat label="Effective CPM" icon={<TrendingDown className="size-3.5" />} value={`₹${cpm.toFixed(1)}`} sub="per 1,000 asli views" />
        <Stat label="Clippers ko diya" icon={<IndianRupee className="size-3.5" />} value={inr(spent)} sub="sirf verified views pe" />
        <Stat label="Escrow me bacha" icon={<Lock className="size-3.5" />} value={inr(escrow)} sub="Campaign end pe refund" />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_380px]">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Total views — 14 din</h2>
            <span className="text-xs text-muted">Sab campaigns</span>
          </div>
          <div className="mt-4"><AreaChart data={series} color="var(--color-brand)" /></div>
        </Card>
        <Card className="flex flex-col">
          <div className="flex items-center justify-between border-b border-line p-4">
            <h2 className="flex items-center gap-2 font-semibold"><Inbox className="size-4 text-brand" /> Review queue</h2>
            <Badge tone={queue.length ? "warn" : "ok"}>{queue.length} pending</Badge>
          </div>
          <div className="max-h-[340px] flex-1 divide-y divide-line overflow-auto">
            {queue.length === 0 && <div className="p-8 text-center text-sm text-muted">Sab clear! Naye clips aate hi yahan dikhenge.</div>}
            {queue.map((x) => (
              <ReviewRow key={x.id} sub={x} db={s.db} showCampaign onDecide={(ok, r) => { s.act((db) => reviewSubmission(db, x.id, ok, r)); s.toast(ok ? "Approve — ab views track honge" : "Reject — clipper ko reason bhej diya"); }} />
            ))}
          </div>
        </Card>
      </div>

      <section className="mt-8">
        <h2 className="font-display text-xl font-bold">Campaigns</h2>
        <Card className="mt-4 divide-y divide-line">
          {camps.length === 0 && <Empty title="Abhi koi campaign nahi" action={<LinkButton href="/brand/new" variant="brand">Pehla campaign</LinkButton>} />}
          {camps.map((c) => {
            const st = campaignStats(s.db, c.id);
            const pct = (c.spent / c.budget) * 100;
            return (
              <Link key={c.id} href={`/brand/campaigns/${c.id}`} className="grid grid-cols-[auto_1fr_auto] items-center gap-4 p-4 hover:bg-surface-2 md:grid-cols-[auto_1fr_180px_90px_90px_auto]">
                <span className={cn("size-11 rounded-xl", `thumb-${c.thumb}`)} />
                <span className="min-w-0">
                  <span className="block truncate font-medium">{c.title}</span>
                  <span className="flex items-center gap-2 text-xs text-muted">
                    <Badge tone={c.status === "live" ? "ok" : c.status === "paused" ? "warn" : "neutral"}>{c.status}</Badge>
                    {c.platforms.map((p) => <PlatformIcon key={p} p={p} className="size-3.5" />)}
                    {c.status === "live" && <span>{daysLeft(c.end_date)} din baaki</span>}
                  </span>
                </span>
                <span className="hidden md:block">
                  <Progress value={pct} tone="brand" />
                  <span className="tnum mt-1 block text-[11px] text-muted">{inr(c.spent)} / {inr(c.budget)}</span>
                </span>
                <span className="tnum hidden text-right text-sm md:block">{compact(st.views)}<span className="block text-[11px] text-muted">views</span></span>
                <span className="tnum hidden text-right text-sm md:block">{st.approved.length}<span className="block text-[11px] text-muted">clips{st.pending ? ` · ${st.pending} new` : ""}</span></span>
                <ArrowRight className="size-4 text-dim" />
              </Link>
            );
          })}
        </Card>
      </section>

      <section className="mt-8">
        <h2 className="font-display text-xl font-bold">Billing</h2>
        <Card className="mt-4 divide-y divide-line">
          {billing.slice(0, 8).map((t) => (
            <div key={t.id} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
              <div className="min-w-0">
                <div className="truncate">{t.note}</div>
                <div className="text-xs text-muted">{timeAgo(t.created_at)} · {t.type === "deposit" ? "Razorpay" : t.type === "refund" ? "Wallet credit" : "GST invoice"}</div>
              </div>
              <span className={cn("tnum font-semibold", t.type === "refund" && "text-ok")}>{t.type === "refund" ? "+" : ""}{inr(t.amount)}</span>
            </div>
          ))}
        </Card>
      </section>
    </div>
  );
}
