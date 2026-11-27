"use client";
import { useState } from "react";
import { AlertTriangle, Check, ExternalLink, X } from "lucide-react";
import type { DB, Submission } from "@/lib/types";
import { FLAG_LABEL } from "@/lib/fraud";
import { compact, daysBetween, timeAgo } from "@/lib/money";
import { Avatar, Badge, Button, PlatformIcon, StatusBadge, cn } from "./ui";
import { Sparkline } from "./charts";

const REASONS = ["Rules follow nahi hue", "#ad label missing", "Low quality / blurry", "Galat source content", "Copyrighted music", "Brand ke against content"];

export function ReviewRow({ sub, db, onDecide, showCampaign }: { sub: Submission; db: DB; onDecide?: (approve: boolean, reason?: string) => void; showCampaign?: boolean }) {
  const [rejecting, setRejecting] = useState(false);
  const user = db.users.find((u) => u.id === sub.clipper_id)!;
  const acc = db.social_accounts.find((a) => a.id === sub.social_account_id);
  const camp = db.campaigns.find((c) => c.id === sub.campaign_id)!;
  const flags = db.flags.filter((f) => f.submission_id === sub.id && !f.decision);
  const snaps = db.view_snapshots.filter((v) => v.submission_id === sub.id).sort((a, b) => a.checked_at.localeCompare(b.checked_at));
  const last = snaps[snaps.length - 1];
  const er = last && last.views ? ((last.likes + last.comments) / last.views) * 100 : null;

  return (
    <div className="p-4">
      <div className="flex flex-wrap items-center gap-3">
        <Avatar text={user.avatar} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
            {user.name}
            {acc && <span className="flex items-center gap-1 text-xs text-muted"><PlatformIcon p={acc.platform} className="size-3.5" />@{acc.handle} · {compact(acc.followers)} · {Math.floor(daysBetween(acc.account_created_at, Date.now()))}d</span>}
          </div>
          <div className="text-xs text-muted">{showCampaign && <>{camp.title} · </>}{timeAgo(sub.created_at)}</div>
        </div>
        {snaps.length > 1 && <Sparkline values={snaps.map((v) => v.views)} color={sub.status === "flagged" ? "var(--color-bad)" : "var(--color-brand)"} />}
        <div className="w-20 text-right">
          <div className="tnum text-sm font-semibold">{compact(sub.views)}</div>
          <div className="text-[11px] text-muted">{er !== null ? `${er.toFixed(1)}% eng.` : "views"}</div>
        </div>
        <StatusBadge status={sub.status} />
      </div>

      {flags.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {flags.map((f) => (
            <span key={f.id} title={f.detail} className="flex items-center gap-1 rounded-md bg-bad/10 px-2 py-1 text-[11px] text-bad"><AlertTriangle className="size-3" />{FLAG_LABEL[f.reason]} <span className="opacity-70">— {f.detail}</span></span>
          ))}
        </div>
      )}

      {onDecide && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <a href={sub.post_url} target="_blank" rel="noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line px-3 text-xs text-muted hover:text-fg"><ExternalLink className="size-3.5" /> Clip dekho</a>
          <div className="ml-auto flex gap-2">
            <Button sz="sm" variant="danger" onClick={() => setRejecting((r) => !r)}><X className="size-3.5" /> Reject</Button>
            <Button sz="sm" variant="ok" onClick={() => onDecide(true)}><Check className="size-3.5" /> {sub.status === "flagged" ? "Clear & approve" : "Approve"}</Button>
          </div>
        </div>
      )}
      {rejecting && onDecide && (
        <div className="animate-in mt-3 rounded-xl bg-bg p-3">
          <div className="mb-2 text-xs text-muted">Clipper ko reason dikhega — clear likho taaki woh sudhaar sake</div>
          <div className="flex flex-wrap gap-1.5">
            {REASONS.map((r) => (
              <button key={r} onClick={() => onDecide(false, r)} className={cn("rounded-full border border-line px-2.5 py-1 text-xs hover:border-bad hover:text-bad")}>{r}</button>
            ))}
          </div>
        </div>
      )}
      {sub.reject_reason && sub.status === "rejected" && <div className="mt-2"><Badge tone="bad">{sub.reject_reason}</Badge></div>}
    </div>
  );
}
