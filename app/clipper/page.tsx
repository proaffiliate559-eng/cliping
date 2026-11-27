"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock, Copy, Eye, Gift, Wallet } from "lucide-react";
import { useStoreMaybe } from "@/lib/store";
import { clipperWallet, viewsSeries } from "@/lib/engine";
import { compact, inr, timeAgo } from "@/lib/money";
import { AreaChart } from "@/components/charts";
import { CampaignCard } from "@/components/campaign-card";
import { Badge, Card, Empty, LinkButton, PlatformIcon, STATUS_META, Skeleton, Stat, StatusBadge, cn } from "@/components/ui";
import type { SubmissionStatus } from "@/lib/types";

const TABS: (SubmissionStatus | "all")[] = ["all", "pending", "approved", "flagged", "rejected"];

export default function ClipperDashboard() {
  const s = useStoreMaybe();
  const [tab, setTab] = useState<(typeof TABS)[number]>("all");
  const [open, setOpen] = useState<string | null>(null);

  const data = useMemo(() => {
    if (!s || s.role !== "clipper") return null;
    const subs = s.db.submissions.filter((x) => x.clipper_id === s.me.id).sort((a, b) => b.created_at.localeCompare(a.created_at));
    const wallet = clipperWallet(s.db, s.me.id);
    const views = subs.filter((x) => x.status === "approved").reduce((a, x) => a + x.views, 0);
    const series = viewsSeries(s.db, subs.filter((x) => x.status === "approved").map((x) => x.id));
    const accounts = s.db.social_accounts.filter((a) => a.user_id === s.me.id);
    const myPlatforms = new Set(accounts.map((a) => a.platform));
    const joined = new Set(subs.map((x) => x.campaign_id));
    const recs = s.db.campaigns
      .filter((c) => c.status === "live" && !joined.has(c.id) && c.platforms.some((p) => myPlatforms.has(p)))
      .sort((a, b) => b.rate_per_1k - a.rate_per_1k)
      .slice(0, 3);
    return { subs, wallet, views, series, accounts, recs };
  }, [s]);

  if (!s) return <Skeleton />;
  if (s.role !== "clipper")
    return <div className="mx-auto max-w-6xl px-4 py-16"><Empty title="Ye clipper dashboard hai" sub="Upar se role 'clipper' chuno." action={<button className="text-accent" onClick={() => s.setRole("clipper")}>Clipper banke dekho</button>} /></div>;
  if (!data) return <Skeleton />;

  const { subs, wallet, views, series, accounts, recs } = data;
  const filtered = tab === "all" ? subs : subs.filter((x) => x.status === tab);
  const setup = [
    { done: true, t: "Phone verify" },
    { done: accounts.length > 0, t: "Social account connect" },
    { done: !!s.me.upi, t: "UPI add" },
    { done: s.me.kyc_status === "verified", t: "PAN KYC" },
    { done: subs.length > 0, t: "Pehla clip submit" },
  ];
  const setupDone = setup.filter((x) => x.done).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="text-sm text-muted">Namaste,</div>
          <h1 className="font-display text-3xl font-bold">{s.me.name.split(" ")[0]} 👋</h1>
        </div>
        <LinkButton href="/campaigns">Naya campaign dhoondo <ArrowRight className="size-4" /></LinkButton>
      </div>

      {setupDone < setup.length && (
        <Card className="mt-6 p-4">
          <div className="flex items-center justify-between text-sm"><span className="font-semibold">Profile setup</span><span className="text-muted">{setupDone}/{setup.length}</span></div>
          <div className="mt-3 flex flex-wrap gap-2">
            {setup.map((x) => (
              <span key={x.t} className={cn("flex items-center gap-1 rounded-full px-2.5 py-1 text-xs", x.done ? "bg-ok/10 text-ok" : "bg-surface-3 text-muted")}>{x.done && <Check className="size-3" />}{x.t}</span>
            ))}
          </div>
        </Card>
      )}

      {/* Money first — clipper ka sabse bada sawaal: "paisa kitna aur kab?" */}
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="col-span-2 flex flex-col justify-between gap-4 border-accent/30 bg-gradient-to-br from-accent/10 to-transparent p-5 lg:col-span-1">
          <div>
            <div className="flex items-center gap-2 text-xs text-muted"><Wallet className="size-3.5" /> Withdraw ke liye ready</div>
            <div className="font-display tnum mt-1 text-3xl font-bold text-accent">{inr(wallet.available)}</div>
          </div>
          <LinkButton href="/clipper/wallet" sz="sm">UPI me nikalo</LinkButton>
        </Card>
        <Stat label="Hold me (7 din)" icon={<Clock className="size-3.5" />} value={inr(wallet.onHold)} tone="warn" sub={wallet.nextRelease ? `Agla unlock ${new Date(wallet.nextRelease).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : "Kuch hold me nahi"} />
        <Stat label="Lifetime kamaai" value={inr(wallet.lifetime)} sub={`${inr(wallet.withdrawn)} withdraw kiya`} />
        <Stat label="Verified views" icon={<Eye className="size-3.5" />} value={compact(views)} sub={`${subs.filter((x) => x.status === "approved").length} live clips`} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_320px]">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Views — pichle 14 din</h2>
            <span className="text-xs text-muted">Har 6–12 ghante update</span>
          </div>
          <div className="mt-4"><AreaChart data={series} /></div>
        </Card>
        <Card className="flex flex-col p-5">
          <div className="flex items-center gap-2 font-semibold"><Gift className="size-4 text-brand" /> Dost laao, bonus pao</div>
          <p className="mt-1 text-sm text-muted">Naye clipper ki pehli kamaai ka 10% tumhe — unka kuch nahi kat-ta.</p>
          <button
            onClick={() => { navigator.clipboard?.writeText(`clipkaro.in/r/${s.me.referral_code}`).catch(() => {}); s.toast("Referral link copy ho gaya"); }}
            className="mt-4 flex items-center justify-between rounded-xl border border-dashed border-line-2 bg-bg px-3 py-2.5 font-mono text-sm"
          >
            clipkaro.in/r/{s.me.referral_code} <Copy className="size-4 text-muted" />
          </button>
          <div className="mt-auto pt-4 text-xs text-muted">1 referral · ₹250 bonus kamaya</div>
        </Card>
      </div>

      {/* Submissions */}
      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold">Mere clips</h2>
          <div className="flex gap-1 overflow-x-auto">
            {TABS.map((t) => {
              const n = t === "all" ? subs.length : subs.filter((x) => x.status === t).length;
              return (
                <button key={t} onClick={() => setTab(t)} className={cn("whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium", tab === t ? "border-fg bg-fg text-bg" : "border-line text-muted")}>
                  {t === "all" ? "Sab" : STATUS_META[t].label.split(" ·")[0]} <span className="opacity-60">{n}</span>
                </button>
              );
            })}
          </div>
        </div>

        <Card className="mt-4 divide-y divide-line">
          {filtered.length === 0 && <div className="p-8 text-center text-sm text-muted">Is filter me koi clip nahi</div>}
          {filtered.map((x) => {
            const c = s.db.campaigns.find((k) => k.id === x.campaign_id)!;
            const isOpen = open === x.id;
            const step = x.status === "pending" ? 1 : x.status === "approved" ? (x.earned > 0 ? 3 : 2) : 1;
            return (
              <div key={x.id}>
                <button onClick={() => setOpen(isOpen ? null : x.id)} className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-3 p-4 text-left hover:bg-surface-2 sm:grid-cols-[auto_1fr_100px_100px_150px]">
                  <span className={cn("grid size-10 place-items-center rounded-xl", `thumb-${c.thumb}`)}><PlatformIcon p={x.platform} /></span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">{c.title}</span>
                    <span className="block text-xs text-muted">{timeAgo(x.created_at)} · ₹{c.rate_per_1k}/1K</span>
                  </span>
                  <span className="tnum hidden text-right text-sm sm:block">{compact(x.views)}<span className="block text-[11px] text-muted">views</span></span>
                  <span className="tnum hidden text-right text-sm font-semibold text-accent sm:block">{inr(x.earned)}<span className="block text-[11px] font-normal text-muted">earned</span></span>
                  <span className="justify-self-end"><StatusBadge status={x.status} /></span>
                </button>
                {isOpen && (
                  <div className="animate-in bg-bg px-4 py-4 text-sm">
                    <div className="flex justify-between sm:hidden"><span className="tnum">{compact(x.views)} views</span><span className="tnum font-semibold text-accent">{inr(x.earned)}</span></div>
                    {x.status === "rejected" || x.status === "flagged" ? (
                      <div className={cn("rounded-xl p-3", x.status === "rejected" ? "bg-bad/10 text-bad" : "bg-warn/10 text-warn")}>
                        <div className="font-semibold">{x.status === "rejected" ? "Kyun reject hua" : "Fraud review chal raha hai"}</div>
                        <div className="mt-0.5 text-xs">{x.reject_reason || STATUS_META[x.status].hint}</div>
                      </div>
                    ) : (
                      <ol className="grid grid-cols-4 gap-2 text-center text-[11px]">
                        {["Submitted", "Approved", "Views → earning", "7 din baad UPI"].map((t, i) => (
                          <li key={t} className="flex flex-col items-center gap-1.5">
                            <span className={cn("h-1 w-full rounded-full", i <= step ? "bg-accent" : "bg-surface-3")} />
                            <span className={i <= step ? "text-fg" : "text-dim"}>{t}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                      <a href={x.post_url} target="_blank" rel="noreferrer" className="text-fg underline-offset-2 hover:underline">Post dekho ↗</a>
                      {x.last_checked && <span>Last check: {timeAgo(x.last_checked)}</span>}
                      <Link href={`/campaigns/${c.id}`} className="hover:text-fg">Campaign →</Link>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </Card>
      </section>

      {recs.length > 0 && (
        <section className="mt-10">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold">Tumhare liye campaigns</h2>
            <Badge tone="accent">Tumhare platforms se match</Badge>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recs.map((c) => <CampaignCard key={c.id} c={c} clippers={new Set(s.db.submissions.filter((x) => x.campaign_id === c.id).map((x) => x.clipper_id)).size} />)}
          </div>
        </section>
      )}
    </div>
  );
}
