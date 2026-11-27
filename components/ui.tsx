import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import type { Platform, SubmissionStatus } from "@/lib/types";

export function cn(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Card({ className, ...p }: ComponentProps<"div">) {
  return <div className={cn("rounded-2xl border border-line bg-surface", className)} {...p} />;
}

type BtnVariant = "primary" | "brand" | "ghost" | "outline" | "danger" | "ok";
const btn: Record<BtnVariant, string> = {
  primary: "bg-accent text-accent-ink hover:brightness-110",
  brand: "bg-brand text-white hover:brightness-110",
  ghost: "text-muted hover:text-fg hover:bg-surface-2",
  outline: "border border-line-2 text-fg hover:bg-surface-2",
  danger: "border border-bad/40 text-bad hover:bg-bad/10",
  ok: "bg-ok/15 text-ok border border-ok/30 hover:bg-ok/25",
};
const size = { sm: "h-8 px-3 text-xs", md: "h-10 px-4 text-sm", lg: "h-12 px-6 text-base" };

export function Button({ variant = "primary", sz = "md", className, ...p }: ComponentProps<"button"> & { variant?: BtnVariant; sz?: keyof typeof size }) {
  return (
    <button
      className={cn("inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-40", btn[variant], size[sz], className)}
      {...p}
    />
  );
}

export function LinkButton({ variant = "primary", sz = "md", className, ...p }: ComponentProps<typeof Link> & { variant?: BtnVariant; sz?: keyof typeof size }) {
  return <Link className={cn("inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition", btn[variant], size[sz], className)} {...p} />;
}

const badgeTone = {
  neutral: "bg-surface-3 text-muted",
  accent: "bg-accent/15 text-accent",
  brand: "bg-brand/15 text-brand",
  ok: "bg-ok/15 text-ok",
  warn: "bg-warn/15 text-warn",
  bad: "bg-bad/15 text-bad",
};
export function Badge({ tone = "neutral", className, children }: { tone?: keyof typeof badgeTone; className?: string; children: ReactNode }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap", badgeTone[tone], className)}>{children}</span>;
}

export const STATUS_META: Record<SubmissionStatus, { label: string; tone: keyof typeof badgeTone; hint: string }> = {
  pending: { label: "Review me", tone: "warn", hint: "Brand/ops 24–48 ghante me check karega" },
  approved: { label: "Approved · tracking", tone: "ok", hint: "Views har 6–12 ghante update hote hain" },
  rejected: { label: "Rejected", tone: "bad", hint: "Reason dekho aur naya clip banao" },
  flagged: { label: "Fraud check", tone: "bad", hint: "Payout hold — manual review chal raha hai" },
};

export function StatusBadge({ status }: { status: SubmissionStatus }) {
  const m = STATUS_META[status];
  return <Badge tone={m.tone}>{m.label}</Badge>;
}

export function Progress({ value, tone = "accent", className }: { value: number; tone?: "accent" | "brand" | "warn" | "bad"; className?: string }) {
  const bg = { accent: "bg-accent", brand: "bg-brand", warn: "bg-warn", bad: "bg-bad" }[tone];
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-surface-3", className)}>
      <div className={cn("h-full rounded-full transition-all", bg)} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function Stat({ label, value, sub, tone, icon }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "accent" | "brand" | "warn"; icon?: ReactNode }) {
  const c = tone === "accent" ? "text-accent" : tone === "brand" ? "text-brand" : tone === "warn" ? "text-warn" : "text-fg";
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-xs text-muted">
        {icon}
        {label}
      </div>
      <div className={cn("font-display tnum mt-1.5 text-2xl font-bold", c)}>{value}</div>
      {sub && <div className="mt-1 text-xs text-muted">{sub}</div>}
    </Card>
  );
}

export function PlatformIcon({ p, className = "size-4" }: { p: Platform; className?: string }) {
  if (p === "youtube")
    return (
      <svg viewBox="0 0 24 24" className={className} aria-label="YouTube Shorts">
        <rect x="2" y="5" width="20" height="14" rx="4" fill="#ff3b3b" />
        <path d="M10 9.2v5.6l4.8-2.8z" fill="#fff" />
      </svg>
    );
  if (p === "instagram")
    return (
      <svg viewBox="0 0 24 24" className={className} aria-label="Instagram Reels">
        <defs>
          <linearGradient id="ig" x1="0" y1="1" x2="1" y2="0">
            <stop offset="0" stopColor="#feda75" />
            <stop offset=".5" stopColor="#d62976" />
            <stop offset="1" stopColor="#4f5bd5" />
          </linearGradient>
        </defs>
        <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="url(#ig)" />
        <circle cx="12" cy="12" r="4.2" fill="none" stroke="#fff" strokeWidth="1.8" />
        <circle cx="17.3" cy="6.7" r="1.1" fill="#fff" />
      </svg>
    );
  return (
    <svg viewBox="0 0 24 24" className={className} aria-label="TikTok">
      <rect x="2" y="2" width="20" height="20" rx="5" fill="#111" stroke="#333" />
      <path d="M13.5 6v7.6a2.6 2.6 0 1 1-2.2-2.6V9a4.6 4.6 0 1 0 4.2 4.6V9.6c.8.6 1.8 1 2.9 1V8.6A2.8 2.8 0 0 1 15.6 6z" fill="#fff" />
    </svg>
  );
}

export const PLATFORM_LABEL: Record<Platform, string> = { youtube: "YT Shorts", instagram: "IG Reels", tiktok: "TikTok" };

export function Empty({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-line-2 px-6 py-12 text-center">
      <div className="font-semibold">{title}</div>
      {sub && <div className="max-w-sm text-sm text-muted">{sub}</div>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Field({ label, hint, children, className }: { label: string; hint?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <label className={cn("flex flex-col gap-1.5", className)}>
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const inputCls =
  "h-11 w-full rounded-xl border border-line-2 bg-surface-2 px-3 text-sm text-fg placeholder:text-dim outline-none focus:border-accent/70 focus:ring-2 focus:ring-accent/20";

export function Skeleton() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="h-8 w-48 animate-pulse rounded-lg bg-surface-2" />
      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-2xl bg-surface" />
        ))}
      </div>
    </div>
  );
}

export function Avatar({ text, className }: { text: string; className?: string }) {
  return <div className={cn("grid size-9 shrink-0 place-items-center rounded-full bg-surface-3 text-xs font-bold", className)}>{text}</div>;
}
