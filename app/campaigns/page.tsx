"use client";
import { useMemo, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { useStoreMaybe } from "@/lib/store";
import { CampaignCard } from "@/components/campaign-card";
import { Empty, PlatformIcon, Skeleton, cn, inputCls } from "@/components/ui";
import type { Platform } from "@/lib/types";
import { inr } from "@/lib/money";

type Sort = "rate" | "budget" | "new" | "ending";

export default function Campaigns() {
  const s = useStoreMaybe();
  const [q, setQ] = useState("");
  const [plat, setPlat] = useState<Platform | "all">("all");
  const [cat, setCat] = useState("All");
  const [sort, setSort] = useState<Sort>("rate");
  const [showDone, setShowDone] = useState(false);

  const cats = useMemo(() => ["All", ...new Set(s?.db.campaigns.map((c) => c.category) ?? [])], [s?.db.campaigns]);

  const list = useMemo(() => {
    if (!s) return [];
    let l = s.db.campaigns.filter((c) => (showDone ? true : c.status === "live"));
    if (plat !== "all") l = l.filter((c) => c.platforms.includes(plat));
    if (cat !== "All") l = l.filter((c) => c.category === cat);
    if (q) {
      const t = q.toLowerCase();
      l = l.filter((c) => (c.title + c.brand_name + c.category + c.description).toLowerCase().includes(t));
    }
    const by: Record<Sort, (a: typeof l[0], b: typeof l[0]) => number> = {
      rate: (a, b) => b.rate_per_1k - a.rate_per_1k,
      budget: (a, b) => b.budget - b.spent - (a.budget - a.spent),
      new: (a, b) => b.created_at.localeCompare(a.created_at),
      ending: (a, b) => a.end_date.localeCompare(b.end_date),
    };
    return [...l].sort((a, b) => Number(!!b.featured && b.status === "live") - Number(!!a.featured && a.status === "live") || by[sort](a, b));
  }, [s, q, plat, cat, sort, showDone]);

  if (!s) return <Skeleton />;
  const live = s.db.campaigns.filter((c) => c.status === "live");
  const pool = live.reduce((a, c) => a + c.budget - c.spent, 0);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <h1 className="font-display text-3xl font-bold">Live campaigns</h1>
          <p className="mt-1 text-muted">
            <span className="tnum font-semibold text-accent">{inr(pool)}</span> abhi escrow me — {live.length} campaigns, sab fully funded.
          </p>
        </div>
        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-dim" />
          <input className={cn(inputCls, "pl-9")} placeholder="Podcast, music, finance…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search campaigns" />
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <div className="flex rounded-xl border border-line bg-surface p-0.5">
          {(["all", "instagram", "youtube", "tiktok"] as const).map((p) => (
            <button key={p} onClick={() => setPlat(p)} className={cn("flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold", plat === p ? "bg-surface-3 text-fg" : "text-muted")}>
              {p !== "all" && <PlatformIcon p={p} className="size-3.5" />}
              {p === "all" ? "Sab" : p === "instagram" ? "Reels" : p === "youtube" ? "Shorts" : "TikTok"}
            </button>
          ))}
        </div>
        <div className="flex gap-1 overflow-x-auto">
          {cats.map((c) => (
            <button key={c} onClick={() => setCat(c)} className={cn("whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium", cat === c ? "border-accent bg-accent/10 text-accent" : "border-line text-muted hover:text-fg")}>
              {c}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs text-muted">
            <input type="checkbox" checked={showDone} onChange={(e) => setShowDone(e.target.checked)} className="accent-[var(--color-accent)]" />
            Completed bhi
          </label>
          <SlidersHorizontal className="size-4 text-dim" />
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="h-9 rounded-lg border border-line bg-surface px-2 text-xs" aria-label="Sort">
            <option value="rate">Sabse zyada rate</option>
            <option value="budget">Sabse zyada budget bacha</option>
            <option value="new">Naye pehle</option>
            <option value="ending">Jaldi khatam</option>
          </select>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((c) => (
          <CampaignCard key={c.id} c={c} clippers={new Set(s.db.submissions.filter((x) => x.campaign_id === c.id).map((x) => x.clipper_id)).size} />
        ))}
      </div>
      {list.length === 0 && <Empty title="Koi campaign match nahi hua" sub="Filter hatao ya baad me check karo — naye campaigns roz aate hain." />}
    </div>
  );
}
