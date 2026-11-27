"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Bell, Compass, LayoutDashboard, Plus, RotateCcw, Shield, Wallet, Link2, Megaphone } from "lucide-react";
import { useStoreMaybe } from "@/lib/store";
import type { Role } from "@/lib/types";
import { cn, Avatar } from "./ui";
import { timeAgo } from "@/lib/money";

const NAV: Record<Role, { href: string; label: string; icon: typeof Compass }[]> = {
  clipper: [
    { href: "/campaigns", label: "Campaigns", icon: Compass },
    { href: "/clipper", label: "Dashboard", icon: LayoutDashboard },
    { href: "/clipper/wallet", label: "Wallet", icon: Wallet },
    { href: "/clipper/accounts", label: "Accounts", icon: Link2 },
  ],
  brand: [
    { href: "/brand", label: "Dashboard", icon: LayoutDashboard },
    { href: "/brand/new", label: "New campaign", icon: Plus },
    { href: "/campaigns", label: "Marketplace", icon: Megaphone },
  ],
  admin: [
    { href: "/admin", label: "Ops console", icon: Shield },
    { href: "/campaigns", label: "Campaigns", icon: Compass },
  ],
};

const HOME: Record<Role, string> = { clipper: "/clipper", brand: "/brand", admin: "/admin" };

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-display text-lg font-bold">
      <span className="grid size-8 place-items-center rounded-lg bg-accent text-accent-ink">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <circle cx="6" cy="7" r="3" />
          <circle cx="6" cy="17" r="3" />
          <path d="M8.5 8.5 20 18M8.5 15.5 20 6" />
        </svg>
      </span>
      ClipKaro
    </Link>
  );
}

export function Nav() {
  const s = useStoreMaybe();
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const role = s?.role ?? "clipper";
  const items = NAV[role];
  const notes = s ? s.db.notifications.filter((n) => n.user_id === s.me.id) : [];
  const unread = notes.filter((n) => !n.read).length;
  const isLanding = path === "/" || path === "/login";

  const switchRole = (r: Role) => {
    s?.setRole(r);
    router.push(HOME[r]);
  };

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line bg-bg/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
          <Logo />
          {!isLanding && (
            <nav className="ml-4 hidden items-center gap-1 md:flex">
              {items.map((it) => (
                <Link
                  key={it.href}
                  href={it.href}
                  className={cn("rounded-lg px-3 py-2 text-sm font-medium transition", path === it.href ? "bg-surface-2 text-fg" : "text-muted hover:text-fg")}
                >
                  {it.label}
                </Link>
              ))}
            </nav>
          )}
          <div className="ml-auto flex items-center gap-2">
            {isLanding ? (
              <>
                <Link href="/campaigns" className="hidden px-3 text-sm text-muted hover:text-fg sm:block">
                  Campaigns dekho
                </Link>
                <Link href="/login" className="rounded-xl bg-accent px-4 py-2 text-sm font-semibold text-accent-ink">
                  Shuru karo
                </Link>
              </>
            ) : (
              s && (
                <>
                  <div className="hidden items-center rounded-xl border border-line bg-surface p-0.5 sm:flex" role="tablist" aria-label="Demo role">
                    {(["clipper", "brand", "admin"] as Role[]).map((r) => (
                      <button
                        key={r}
                        onClick={() => switchRole(r)}
                        className={cn(
                          "rounded-lg px-2.5 py-1 text-xs font-semibold capitalize transition",
                          role === r ? (r === "brand" ? "bg-brand text-white" : r === "admin" ? "bg-surface-3 text-fg" : "bg-accent text-accent-ink") : "text-muted hover:text-fg",
                        )}
                      >
                        {r === "brand" ? "Creator/Brand" : r}
                      </button>
                    ))}
                  </div>
                  <div className="relative">
                    <button onClick={() => setOpen((o) => !o)} className="relative grid size-9 place-items-center rounded-xl text-muted hover:bg-surface-2 hover:text-fg" aria-label="Notifications">
                      <Bell className="size-5" />
                      {unread > 0 && <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-accent" />}
                    </button>
                    {open && (
                      <div className="animate-in absolute right-0 top-11 w-80 rounded-2xl border border-line bg-surface-2 p-2 shadow-2xl">
                        <div className="flex items-center justify-between px-2 py-1.5">
                          <span className="text-sm font-semibold">Notifications</span>
                          <button className="text-xs text-muted hover:text-fg" onClick={() => { s.act((db) => ({ ...db, notifications: db.notifications.map((n) => (n.user_id === s.me.id ? { ...n, read: true } : n)) })); }}>
                            Sab read
                          </button>
                        </div>
                        <div className="max-h-80 overflow-auto">
                          {notes.length === 0 && <div className="px-2 py-6 text-center text-sm text-muted">Kuch naya nahi</div>}
                          {notes.slice(0, 12).map((n) => (
                            <div key={n.id} className={cn("rounded-lg px-2 py-2 text-sm", !n.read && "bg-surface-3")}>
                              <div>{n.text}</div>
                              <div className="mt-0.5 text-xs text-dim">{timeAgo(n.created_at)}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                  <button onClick={s.reset} title="Demo data reset" className="hidden size-9 place-items-center rounded-xl text-muted hover:bg-surface-2 hover:text-fg sm:grid" aria-label="Reset demo">
                    <RotateCcw className="size-4" />
                  </button>
                  <Avatar text={s.me.avatar} className={role === "brand" ? "bg-brand/20 text-brand" : role === "clipper" ? "bg-accent/15 text-accent" : ""} />
                </>
              )
            )}
          </div>
        </div>
        {!isLanding && s && (
          <div className="flex gap-1 overflow-x-auto border-t border-line px-4 py-2 sm:hidden">
            {(["clipper", "brand", "admin"] as Role[]).map((r) => (
              <button key={r} onClick={() => switchRole(r)} className={cn("rounded-lg px-2.5 py-1 text-xs font-semibold capitalize", role === r ? "bg-surface-3 text-fg" : "text-muted")}>
                {r === "brand" ? "Creator/Brand" : r}
              </button>
            ))}
            <span className="ml-auto self-center text-[10px] text-dim">demo role</span>
          </div>
        )}
      </header>

      {/* Mobile bottom tab bar (PWA feel) */}
      {!isLanding && (
        <nav className="fixed inset-x-0 bottom-0 z-50 border-t border-line bg-bg/90 backdrop-blur-xl md:hidden">
          <div className="mx-auto flex max-w-md justify-around px-2 pb-[max(env(safe-area-inset-bottom),6px)] pt-1.5">
            {items.map((it) => {
              const Icon = it.icon;
              const active = path === it.href;
              return (
                <Link key={it.href} href={it.href} className={cn("flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1 text-[10px] font-medium", active ? (role === "brand" ? "text-brand" : "text-accent") : "text-muted")}>
                  <Icon className="size-5" />
                  {it.label}
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </>
  );
}
