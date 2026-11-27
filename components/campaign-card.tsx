import Link from "next/link";
import { Flame, Lock } from "lucide-react";
import type { Campaign } from "@/lib/types";
import { compact, daysLeft, inr } from "@/lib/money";
import { Badge, PlatformIcon, Progress, cn } from "./ui";

export function CampaignCard({ c, clippers }: { c: Campaign; clippers: number }) {
  const remaining = c.budget - c.spent;
  const pct = (c.spent / c.budget) * 100;
  const done = c.status !== "live";
  const left = daysLeft(c.end_date);
  return (
    <Link href={`/campaigns/${c.id}`} className={cn("group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition hover:border-line-2 hover:bg-surface-2", done && "opacity-60")}>
      <div className={cn("relative h-28 p-3", `thumb-${c.thumb}`)}>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full bg-black/45 px-2 py-0.5 text-[11px] font-semibold backdrop-blur">{c.category}</span>
          <span className="rounded-full bg-black/45 px-2 py-0.5 text-[11px] backdrop-blur">{c.language}</span>
          {c.featured && (
            <span className="flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-accent-ink">
              <Flame className="size-3" /> Featured
            </span>
          )}
        </div>
        <div className="absolute bottom-3 left-3 flex gap-1">
          {c.platforms.map((p) => (
            <span key={p} className="grid size-6 place-items-center rounded-md bg-black/45 backdrop-blur">
              <PlatformIcon p={p} className="size-4" />
            </span>
          ))}
        </div>
        {!done && (
          <span className="absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-black/45 px-2 py-0.5 text-[11px] backdrop-blur" title="Poora budget escrow me jama hai">
            <Lock className="size-3" /> Funded
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="text-xs text-muted">{c.brand_name}</div>
        <div className="mt-0.5 line-clamp-2 font-semibold leading-snug">{c.title}</div>
        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between">
            <div>
              <span className="font-display tnum text-2xl font-bold text-accent">₹{c.rate_per_1k}</span>
              <span className="text-xs text-muted"> /1K views</span>
            </div>
            {done ? <Badge>Complete</Badge> : <span className="text-xs text-muted">{left} din baaki</span>}
          </div>
          <Progress value={pct} className="mt-2.5" tone={pct > 85 ? "warn" : "accent"} />
          <div className="mt-1.5 flex justify-between text-[11px] text-muted">
            <span className="tnum">{inr(remaining)} bacha</span>
            <span>{clippers} {clippers === 1 ? "clipper" : "clippers"} · {compact((remaining / c.rate_per_1k) * 1000)} views left</span>
          </div>
        </div>
      </div>
    </Link>
  );
}
