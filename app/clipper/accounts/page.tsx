"use client";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Link2, Plus, Unlink } from "lucide-react";
import { useStoreMaybe } from "@/lib/store";
import { checkAccount, FRAUD_RULES } from "@/lib/fraud";
import { uid } from "@/lib/engine";
import { compact, daysBetween } from "@/lib/money";
import { Badge, Button, Card, Empty, Field, PLATFORM_LABEL, PlatformIcon, Skeleton, cn, inputCls } from "@/components/ui";
import type { Platform } from "@/lib/types";

const INFO: Record<Platform, string> = {
  instagram: "Business ya Creator account chahiye (free switch). Meta login se permission dete hi reels ke views auto-track honge.",
  youtube: "Google login se channel connect karo. Shorts ke public views YouTube Data API se aate hain.",
  tiktok: "Sirf international clippers ke liye (India me TikTok banned hai).",
};

export default function Accounts() {
  const s = useStoreMaybe();
  const [adding, setAdding] = useState<Platform | null>(null);
  const [handle, setHandle] = useState("");

  if (!s) return <Skeleton />;
  if (s.role !== "clipper") return <div className="mx-auto max-w-6xl px-4 py-16"><Empty title="Ye clippers ke liye hai" sub="Upar se role 'clipper' chuno." /></div>;
  const accounts = s.db.social_accounts.filter((a) => a.user_id === s.me.id);

  const connect = () => {
    if (!adding || !handle.trim()) return;
    // Simulated OAuth result. In production this comes from the platform callback.
    const days = 40 + Math.floor(Math.random() * 600);
    s.act((db) => ({
      ...db,
      social_accounts: [
        ...db.social_accounts,
        { id: uid("sa"), user_id: s.me.id, platform: adding, handle: handle.replace(/^@/, "").trim(), followers: 500 + Math.floor(Math.random() * 30000), account_created_at: new Date(Date.now() - days * 86400000).toISOString(), verified: true },
      ],
    }));
    s.toast(`@${handle.replace(/^@/, "")} connect ho gaya`);
    setAdding(null);
    setHandle("");
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="font-display text-3xl font-bold">Connected accounts</h1>
      <p className="mt-1 text-muted">Views automatically track karne ke liye accounts OAuth se connect karo. Hum kabhi post nahi karte, sirf views padhte hain.</p>

      <div className="mt-6 space-y-3">
        {accounts.map((a) => {
          const issues = checkAccount(a);
          const age = Math.floor(daysBetween(a.account_created_at, Date.now()));
          return (
            <Card key={a.id} className="flex flex-wrap items-center gap-4 p-4">
              <PlatformIcon p={a.platform} className="size-9" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 font-semibold">@{a.handle} {a.verified && <Badge tone="ok"><CheckCircle2 className="size-3" /> OAuth</Badge>}</div>
                <div className="text-xs text-muted">{PLATFORM_LABEL[a.platform]} · {compact(a.followers)} followers · {age} din purana</div>
              </div>
              {issues.length ? (
                <div className="flex items-start gap-1.5 rounded-lg bg-warn/10 px-3 py-2 text-xs text-warn"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" /><span>{issues.map((i) => i.detail).join(" · ")} — clips review me jaayenge</span></div>
              ) : (
                <Badge tone="ok">Eligible</Badge>
              )}
              <button className="grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-bad" title="Disconnect" aria-label="Disconnect"
                onClick={() => s.act((db) => ({ ...db, social_accounts: db.social_accounts.filter((x) => x.id !== a.id) }))}>
                <Unlink className="size-4" />
              </button>
            </Card>
          );
        })}
      </div>

      <h2 className="mt-10 font-semibold">Naya account jodo</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {(["instagram", "youtube", "tiktok"] as Platform[]).map((p) => (
          <button key={p} onClick={() => setAdding(p)} className={cn("rounded-2xl border p-4 text-left transition", adding === p ? "border-accent bg-accent/5" : "border-line bg-surface hover:border-line-2")}>
            <div className="flex items-center justify-between"><PlatformIcon p={p} className="size-7" /><Plus className="size-4 text-muted" /></div>
            <div className="mt-3 font-semibold">{PLATFORM_LABEL[p]}</div>
            <div className="mt-1 text-xs text-muted">{INFO[p]}</div>
          </button>
        ))}
      </div>
      {adding && (
        <Card className="animate-in mt-4 p-5">
          <Field label={`${PLATFORM_LABEL[adding]} handle`} hint="Demo: asli app me yahan platform ka login popup khulega.">
            <input className={inputCls} placeholder="@yourpage" value={handle} onChange={(e) => setHandle(e.target.value)} autoFocus />
          </Field>
          <div className="mt-4 flex gap-2">
            <Button onClick={connect} disabled={!handle.trim()}><Link2 className="size-4" /> Login karke connect</Button>
            <Button variant="ghost" onClick={() => setAdding(null)}>Cancel</Button>
          </div>
        </Card>
      )}

      <Card className="mt-10 p-5">
        <h2 className="font-semibold">Eligibility rules</h2>
        <ul className="mt-3 grid gap-2 text-sm text-muted sm:grid-cols-2">
          <li>• Account kam se kam {FRAUD_RULES.minAccountAgeDays} din purana</li>
          <li>• Kam se kam {FRAUD_RULES.minFollowers} real followers</li>
          <li>• Engagement (likes+comments) 0.5% se upar</li>
          <li>• Bought views / bots = ban + earning zabt</li>
        </ul>
      </Card>
    </div>
  );
}
