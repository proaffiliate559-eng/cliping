"use client";
import { use, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Download, ExternalLink, Info, Lock, Trophy } from "lucide-react";
import { useStoreMaybe } from "@/lib/store";
import { submitClip } from "@/lib/engine";
import { detectPlatform } from "@/lib/fraud";
import { compact, daysLeft, earningForViews, inr, timeAgo } from "@/lib/money";
import { Avatar, Badge, Button, Card, Empty, LinkButton, PLATFORM_LABEL, PlatformIcon, Progress, Skeleton, StatusBadge, cn, inputCls } from "@/components/ui";

export default function CampaignDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const s = useStoreMaybe();
  const [url, setUrl] = useState("");
  const [acc, setAcc] = useState("");
  const [ack, setAck] = useState<boolean[]>([]);
  const [err, setErr] = useState<string | null>(null);

  const c = s?.db.campaigns.find((x) => x.id === id);
  const leaderboard = useMemo(() => {
    if (!s || !c) return [];
    const m = new Map<string, { views: number; earned: number; clips: number }>();
    for (const sub of s.db.submissions.filter((x) => x.campaign_id === c.id && x.status === "approved")) {
      const r = m.get(sub.clipper_id) ?? { views: 0, earned: 0, clips: 0 };
      r.views += sub.views;
      r.earned += sub.earned;
      r.clips++;
      m.set(sub.clipper_id, r);
    }
    return [...m.entries()].map(([uid, r]) => ({ user: s.db.users.find((u) => u.id === uid)!, ...r })).sort((a, b) => b.views - a.views);
  }, [s, c]);

  if (!s) return <Skeleton />;
  if (!c) return <div className="mx-auto max-w-6xl px-4 py-16"><Empty title="Campaign nahi mila" action={<LinkButton href="/campaigns" variant="outline">Campaigns pe wapas</LinkButton>} /></div>;

  const remaining = c.budget - c.spent;
  const pct = (c.spent / c.budget) * 100;
  const myAccounts = s.db.social_accounts.filter((a) => a.user_id === s.me.id && c.platforms.includes(a.platform));
  const mySubs = s.db.submissions.filter((x) => x.campaign_id === c.id && x.clipper_id === s.me.id);
  const checklist = [...c.rules, "Maine #ad / paid partnership label lagaya hai"];
  const allAck = checklist.every((_, i) => ack[i]);
  const linkPlatform = url ? detectPlatform(url) : null;
  const selectedAcc = acc || myAccounts[0]?.id || "";

  const submit = () => {
    setErr(null);
    const e = s.act((db) => submitClip(db, { campaign_id: c.id, clipper_id: s.me.id, social_account_id: selectedAcc, post_url: url }));
    if (e) return setErr(e);
    setUrl("");
    setAck([]);
    s.toast("Clip submit ho gaya! Review 24–48 ghante me.");
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link href="/campaigns" className="mb-4 inline-flex items-center gap-1 text-sm text-muted hover:text-fg">
        <ArrowLeft className="size-4" /> Sab campaigns
      </Link>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_380px]">
        {/* LEFT */}
        <div className="min-w-0 space-y-6">
          <div className={cn("relative overflow-hidden rounded-3xl p-6 sm:p-8", `thumb-${c.thumb}`)}>
            <div className="flex flex-wrap gap-1.5">
              <span className="rounded-full bg-black/45 px-2.5 py-1 text-xs font-semibold backdrop-blur">{c.category}</span>
              <span className="rounded-full bg-black/45 px-2.5 py-1 text-xs backdrop-blur">{c.language}</span>
              {c.status !== "live" && <span className="rounded-full bg-black/60 px-2.5 py-1 text-xs font-semibold backdrop-blur">{c.status === "completed" ? "Complete" : "Paused"}</span>}
            </div>
            <h1 className="font-display mt-10 text-2xl font-bold sm:text-4xl">{c.title}</h1>
            <div className="mt-2 text-sm opacity-80">by {c.brand_name}</div>
          </div>

          <Card className="p-5">
            <h2 className="font-semibold">Campaign kya hai</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">{c.description}</p>
            <div className="mt-5 grid grid-cols-3 gap-2 text-center">
              {[10_000, 100_000, 500_000].map((v) => {
                const e = earningForViews(v, c.rate_per_1k);
                const capped = c.max_payout_per_clip ? Math.min(e, c.max_payout_per_clip) : e;
                return (
                  <div key={v} className="rounded-xl bg-bg p-3">
                    <div className="text-xs text-muted">{compact(v)} views</div>
                    <div className="tnum font-display text-lg font-bold text-accent">{inr(capped)}</div>
                  </div>
                );
              })}
            </div>
            {c.max_payout_per_clip && <p className="mt-2 text-xs text-muted">Ek clip pe max {inr(c.max_payout_per_clip)} — zyada kamaane ke liye zyada clips banao.</p>}
          </Card>

          <Card className="p-5">
            <h2 className="font-semibold">Rules</h2>
            <ul className="mt-3 space-y-2">
              {c.rules.map((r) => (
                <li key={r} className="flex gap-2 text-sm">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-accent" /> {r}
                </li>
              ))}
              <li className="flex gap-2 text-sm text-muted">
                <Info className="mt-0.5 size-4 shrink-0" /> Kam se kam {compact(c.min_views_to_qualify)} views pe payout shuru. Views 6–12 ghante me update.
              </li>
            </ul>
          </Card>

          <Card className="p-5">
            <h2 className="font-semibold">Source content</h2>
            <p className="mt-1 text-xs text-muted">Sirf yahi approved source use karo. Brand ne likhit me clips banwane ka haq confirm kiya hai.</p>
            <div className="mt-3 space-y-2">
              {c.source_links.map((l) => (
                <a key={l} href={l} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 rounded-xl border border-line bg-bg px-3 py-2.5 text-sm hover:border-line-2">
                  <span className="truncate">{l.replace(/^https?:\/\//, "")}</span>
                  {l.includes("drive") ? <Download className="size-4 shrink-0 text-muted" /> : <ExternalLink className="size-4 shrink-0 text-muted" />}
                </a>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h2 className="flex items-center gap-2 font-semibold"><Trophy className="size-4 text-warn" /> Top clippers</h2>
            <div className="mt-3 divide-y divide-line">
              {leaderboard.length === 0 && <p className="py-4 text-sm text-muted">Abhi koi approved clip nahi — pehle bano!</p>}
              {leaderboard.slice(0, 5).map((r, i) => (
                <div key={r.user.id} className="flex items-center gap-3 py-2.5">
                  <span className="w-5 text-center text-sm font-bold text-dim">{i + 1}</span>
                  <Avatar text={r.user.avatar} className="size-8" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium">{r.user.name} {r.user.id === s.me.id && <Badge tone="accent">Aap</Badge>}</div>
                    <div className="text-xs text-muted">{r.clips} clips</div>
                  </div>
                  <div className="text-right">
                    <div className="tnum text-sm font-semibold">{compact(r.views)}</div>
                    <div className="tnum text-xs text-accent">{inr(r.earned)}</div>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* RIGHT — sticky action panel */}
        <div className="order-first min-w-0 space-y-4 lg:order-none lg:sticky lg:top-20 lg:self-start">
          <Card className="p-5">
            <div className="flex items-end justify-between">
              <div>
                <span className="font-display tnum text-4xl font-bold text-accent">₹{c.rate_per_1k}</span>
                <span className="text-sm text-muted"> / 1K views</span>
              </div>
              <span className="flex items-center gap-1 text-xs text-ok"><Lock className="size-3" /> Escrow funded</span>
            </div>
            <Progress value={pct} className="mt-4" tone={pct > 85 ? "warn" : "accent"} />
            <div className="mt-2 flex justify-between text-xs">
              <span className="tnum text-muted">{inr(c.spent)} paid</span>
              <span className="tnum font-semibold">{inr(remaining)} bacha</span>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-line pt-4 text-sm">
              <div><dt className="text-xs text-muted">Total budget</dt><dd className="tnum font-semibold">{inr(c.budget)}</dd></div>
              <div><dt className="text-xs text-muted">Time left</dt><dd className="font-semibold">{c.status === "live" ? `${daysLeft(c.end_date)} din` : "—"}</dd></div>
              <div><dt className="text-xs text-muted">Max / clip</dt><dd className="tnum font-semibold">{c.max_payout_per_clip ? inr(c.max_payout_per_clip) : "No cap"}</dd></div>
              <div><dt className="text-xs text-muted">Platforms</dt><dd className="flex gap-1">{c.platforms.map((p) => <PlatformIcon key={p} p={p} />)}</dd></div>
            </dl>
          </Card>

          {s.role === "clipper" && c.status === "live" && (
            <Card className="p-5">
              <h2 className="font-semibold">Clip submit karo</h2>
              {myAccounts.length === 0 ? (
                <div className="mt-3 rounded-xl bg-warn/10 p-3 text-sm text-warn">
                  Is campaign ke platforms ({c.platforms.map((p) => PLATFORM_LABEL[p]).join(", ")}) ka koi account connected nahi.
                  <LinkButton href="/clipper/accounts" sz="sm" variant="outline" className="mt-2 w-full">Account connect karo</LinkButton>
                </div>
              ) : (
                <div className="mt-3 space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {myAccounts.map((a) => (
                      <button key={a.id} onClick={() => setAcc(a.id)} className={cn("flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs", selectedAcc === a.id ? "border-accent bg-accent/10" : "border-line")}>
                        <PlatformIcon p={a.platform} className="size-3.5" /> @{a.handle}
                      </button>
                    ))}
                  </div>
                  <div>
                    <input className={inputCls} placeholder="https://instagram.com/reel/…" value={url} onChange={(e) => setUrl(e.target.value)} aria-label="Post link" />
                    {url && (
                      <div className={cn("mt-1 text-xs", linkPlatform ? "text-ok" : "text-bad")}>
                        {linkPlatform ? `✓ ${PLATFORM_LABEL[linkPlatform]} link detect hua` : "Reel / Shorts / TikTok link nahi lag raha"}
                      </div>
                    )}
                  </div>
                  <fieldset className="space-y-1.5 rounded-xl bg-bg p-3">
                    <legend className="sr-only">Rules checklist</legend>
                    <div className="mb-1 text-xs font-semibold text-muted">Submit se pehle confirm karo</div>
                    {checklist.map((r, i) => (
                      <label key={r} className="flex cursor-pointer gap-2 text-xs">
                        <input type="checkbox" checked={!!ack[i]} onChange={(e) => setAck((a) => { const n = [...a]; n[i] = e.target.checked; return n; })} className="mt-0.5 accent-[var(--color-accent)]" />
                        {r}
                      </label>
                    ))}
                  </fieldset>
                  {err && <div className="rounded-lg bg-bad/10 px-3 py-2 text-xs text-bad">{err}</div>}
                  <Button className="w-full" disabled={!url || !allAck} onClick={submit}>Submit for review</Button>
                </div>
              )}
            </Card>
          )}

          {s.role === "clipper" && mySubs.length > 0 && (
            <Card className="p-5">
              <h2 className="text-sm font-semibold">Mere clips is campaign me</h2>
              <div className="mt-3 space-y-2">
                {mySubs.map((m) => (
                  <div key={m.id} className="rounded-xl bg-bg p-3 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5"><PlatformIcon p={m.platform} className="size-3.5" /><span className="truncate text-xs text-muted">{m.post_url.replace(/^https?:\/\//, "")}</span></span>
                      <StatusBadge status={m.status} />
                    </div>
                    <div className="mt-2 flex justify-between text-xs">
                      <span className="tnum">{compact(m.views)} views</span>
                      <span className="tnum font-semibold text-accent">{inr(m.earned)}</span>
                    </div>
                    {m.reject_reason && <div className="mt-1 text-xs text-bad">{m.reject_reason}</div>}
                    <div className="mt-1 text-[11px] text-dim">{timeAgo(m.created_at)}</div>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {s.role === "brand" && c.brand_id === s.me.id && <LinkButton href={`/brand/campaigns/${c.id}`} variant="brand" className="w-full">Campaign manage karo</LinkButton>}
          {s.role === "brand" && c.brand_id !== s.me.id && <p className="text-center text-xs text-muted">Ye doosre brand ka campaign hai — sirf preview.</p>}
          {s.role === "admin" && <LinkButton href="/admin" variant="outline" className="w-full">Ops console</LinkButton>}
        </div>
      </div>
    </div>
  );
}
