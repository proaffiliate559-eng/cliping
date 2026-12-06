"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink, Gift, Home, Image as ImageIcon, LayoutDashboard, LogOut, Store, User, Users, UtensilsCrossed, Images } from "lucide-react";
import { signOut } from "@/app/admin/actions";
import type { Role } from "@/lib/admin/auth";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/home", label: "Homepage", icon: Home },
  { href: "/admin/menu", label: "Menu & prices", icon: UtensilsCrossed },
  { href: "/admin/offers", label: "Offers", icon: Gift },
  { href: "/admin/settings", label: "Brand & contact", icon: Store },
  { href: "/admin/gallery", label: "About & gallery", icon: Images },
  { href: "/admin/media", label: "Media", icon: ImageIcon },
  { href: "/admin/team", label: "Team", icon: Users, admin: true },
  { href: "/admin/account", label: "Account", icon: User },
];

export function AdminShell({ email, role, children }: { email: string; role: Role; children: React.ReactNode }) {
  const path = usePathname();
  const items = NAV.filter((n) => !n.admin || role === "admin");
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));

  return (
    <div className="min-h-dvh bg-cream text-charcoal">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-charcoal/10 bg-white md:flex">
        <div className="flex h-16 items-center gap-2 px-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/logo-orange.svg" alt="Shawarma.in" className="h-7 w-auto" />
          <span className="rounded-full bg-beige px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide">CMS</span>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-2" aria-label="Admin">
          {items.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${active(href) ? "bg-orange text-white" : "hover:bg-beige"}`}>
              <Icon className="size-[18px]" />{label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-charcoal/10 p-3 text-sm">
          <a href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2 font-semibold hover:bg-beige"><ExternalLink className="size-[18px]" />View website</a>
          <p className="truncate px-3 pt-2 text-xs text-muted" title={email}>{email} · <span className="capitalize">{role}</span></p>
          <form action={signOut}><button className="mt-1 flex w-full items-center gap-3 rounded-xl px-3 py-2 font-semibold text-alert hover:bg-alert/10"><LogOut className="size-[18px]" />Sign out</button></form>
        </div>
      </aside>

      {/* Mobile top bar + scrollable tabs */}
      <header className="sticky top-0 z-30 border-b border-charcoal/10 bg-white md:hidden">
        <div className="flex h-14 items-center justify-between px-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/logo-orange.svg" alt="Shawarma.in" className="h-6 w-auto" />
          <div className="flex items-center gap-1">
            <a href="/" target="_blank" aria-label="View website" className="grid size-10 place-items-center rounded-full hover:bg-beige"><ExternalLink className="size-5" /></a>
            <form action={signOut}><button aria-label="Sign out" className="grid size-10 place-items-center rounded-full text-alert hover:bg-alert/10"><LogOut className="size-5" /></button></form>
          </div>
        </div>
        <nav className="no-scrollbar flex gap-1.5 overflow-x-auto px-3 pb-2.5" aria-label="Admin">
          {items.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={active(href) ? "page" : undefined}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-[13px] font-semibold ${active(href) ? "bg-orange text-white" : "bg-beige/70"}`}>
              <Icon className="size-4" />{label}
            </Link>
          ))}
        </nav>
      </header>

      <main className="px-4 py-5 md:ml-64 md:px-8 md:py-8">
        <div className="mx-auto max-w-4xl">{children}</div>
      </main>
    </div>
  );
}
