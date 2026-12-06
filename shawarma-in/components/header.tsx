"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Phone, Search, ShoppingCart, Sparkles, X } from "lucide-react";
import { NAV, telLink } from "@/lib/site";
import { useContent } from "@/lib/content/context";
import { useCart } from "@/lib/cart";
import { Btn } from "./ui";

/** Figma "Promo Bar": charcoal strip above the navbar. */
export function PromoBar() {
  const { offers } = useContent();
  if (!offers.promoEnabled || !(offers.promoText || offers.promoCode)) return null;
  return (
    <div className="bg-charcoal py-2 text-center text-xs font-semibold text-white md:py-2.5 md:text-sm md:font-medium">
      <p className="flex items-center justify-center gap-2.5 px-4">
        <Sparkles className="hidden size-4 text-highlight md:block" aria-hidden />
        <span className="md:hidden">{offers.promoTextShort}</span>
        <span className="hidden md:inline">{offers.promoText}</span>
        <span className="font-extrabold text-highlight">{offers.promoCode}</span>
      </p>
    </div>
  );
}

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [hash, setHash] = useState("");
  const cart = useCart();
  const { settings } = useContent();

  useEffect(() => {
    const sync = () => setHash(window.location.hash);
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [pathname]);

  useEffect(() => setOpen(false), [pathname, hash]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const isActive = (href: string) => {
    const [path, h] = href.split("#");
    if (path !== pathname) return false;
    if (path === "/") return h === "offers" ? hash === "#offers" : hash !== "#offers";
    if (path === "/contact") return h === "locations" ? hash !== "#contact-form" : hash === "#contact-form";
    return true;
  };

  const iconBtn = "relative grid size-[42px] place-items-center rounded-full border border-ivory bg-white text-charcoal transition hover:border-orange hover:text-orange md:size-[46px]";

  return (
    <header className="sticky top-0 z-50 border-b border-ivory bg-cream">
      <div className="container-x flex h-[84px] items-center justify-between gap-4 md:h-[116px]">
        {/* Mobile: menu button on the left (Figma mobile header) */}
        <button
          onClick={() => setOpen((o) => !o)}
          className="grid size-10 place-items-center rounded-full text-charcoal lg:hidden"
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
        >
          {open ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>

        <Link href="/" className="shrink-0 max-lg:absolute max-lg:left-1/2 max-lg:-translate-x-1/2" aria-label={`${settings.name} home`}>
          <img src={settings.logo || "/figma/logo-orange.svg"} alt={settings.name} width={112} height={80} className="h-[60px] w-auto md:h-20" />
        </Link>

        <nav className="hidden lg:block" aria-label="Main">
          <ul className="flex items-center gap-10">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className={`text-base transition hover:text-orange ${isActive(n.href) ? "font-bold text-orange" : "font-medium text-charcoal"}`}
                  aria-current={isActive(n.href) ? "page" : undefined}
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-4">
          <Link href="/menu" className={`${iconBtn} hidden md:grid`} aria-label="Browse the menu">
            <Search className="size-5" strokeWidth={2} />
          </Link>
          <Link href="/order" className={iconBtn} aria-label={`Cart, ${cart.count} items`}>
            <ShoppingCart className="size-5" strokeWidth={2} />
            {cart.count > 0 && (
              <span className="absolute -right-1 -top-1.5 grid min-w-[19px] place-items-center rounded-full bg-orange px-1.5 text-[11px] font-bold leading-[18px] text-white">{cart.count}</span>
            )}
          </Link>
          <div className="hidden md:block"><Btn href="/menu">Order Now</Btn></div>
        </div>
      </div>

      {/* Mobile drawer */}
      <div className={`absolute inset-x-0 top-full z-40 h-[calc(100dvh-84px)] bg-cream transition-all duration-300 md:h-[calc(100dvh-116px)] lg:hidden ${open ? "visible opacity-100" : "invisible opacity-0"}`}>
        <nav className="container-x flex h-full flex-col overflow-y-auto pb-28 pt-6" aria-label="Mobile">
          <ul className="flex flex-col">
            {NAV.map((n, i) => (
              <li key={n.href} style={{ transitionDelay: open ? `${i * 40}ms` : "0ms" }} className={`transition duration-300 ${open ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}>
                <Link href={n.href} className={`flex items-center justify-between border-b border-ivory py-4 text-2xl font-bold ${isActive(n.href) ? "text-orange" : ""}`}>
                  {n.label}
                  <span className="text-orange" aria-hidden>→</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8 grid gap-3">
            <Btn href="/menu">Order Now</Btn>
            <Btn href={telLink(settings.phone)} external variant="outline"><Phone className="size-4" /> {settings.phoneDisplay}</Btn>
          </div>
          <p className="mt-auto pt-10 text-center text-sm font-medium text-muted">{settings.area} · {settings.hours}</p>
        </nav>
      </div>
    </header>
  );
}
