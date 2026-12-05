"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Phone, ShoppingBag, X } from "lucide-react";
import { NAV, SITE, telLink } from "@/lib/site";
import { useCart } from "@/lib/cart";
import { Btn } from "./ui";

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [hash, setHash] = useState("");
  const cart = useCart();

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
    if (path === "/contact") return h === "locations" ? hash !== "#contact-form" : hash === "#contact-form";
    return true;
  };

  return (
    <header className="sticky top-0 z-50 border-b border-charcoal/5 bg-ivory/90 backdrop-blur-md">
      <div className="container-x flex h-16 items-center justify-between gap-4 md:h-[76px]">
        <Link href="/" className="shrink-0 py-2" aria-label="shawarma.in home">
          <img src="/logo.svg" alt="shawarma.in" width={160} height={41} className="h-9 w-auto min-w-[120px] md:h-10" />
        </Link>

        <nav className="hidden lg:block" aria-label="Main">
          <ul className="flex items-center gap-1">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  className={`relative rounded-full px-4 py-2 text-[15px] font-medium transition hover:text-orange ${isActive(n.href) ? "text-orange" : "text-charcoal"}`}
                  aria-current={isActive(n.href) ? "page" : undefined}
                >
                  {n.label}
                  {isActive(n.href) && <span className="absolute inset-x-4 -bottom-0.5 h-0.5 rounded-full bg-orange" />}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-2">
          <Link href="/order" className="relative grid size-11 place-items-center rounded-full text-charcoal transition hover:bg-white/60 hover:text-orange" aria-label={`Cart, ${cart.count} items`}>
            <ShoppingBag className="size-[22px]" strokeWidth={2} />
            {cart.count > 0 && (
              <span className="absolute right-0.5 top-0.5 grid min-w-5 place-items-center rounded-full bg-orange px-1 text-[11px] font-bold leading-5 text-white">{cart.count}</span>
            )}
          </Link>
          <div className="hidden md:block"><Btn href="/menu" arrow>Order Now</Btn></div>
          <button
            onClick={() => setOpen((o) => !o)}
            className="grid size-11 place-items-center rounded-full text-charcoal hover:bg-white/60 lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
          >
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      <div className={`fixed inset-x-0 bottom-0 top-16 z-40 bg-ivory transition-all duration-300 md:top-[76px] lg:hidden ${open ? "visible opacity-100" : "invisible opacity-0"}`}>
        <nav className="container-x flex h-full flex-col overflow-y-auto pb-10 pt-6" aria-label="Mobile">
          <ul className="flex flex-col">
            {NAV.map((n, i) => (
              <li key={n.href} style={{ transitionDelay: open ? `${i * 40}ms` : "0ms" }} className={`transition duration-300 ${open ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"}`}>
                <Link href={n.href} className={`flex items-center justify-between border-b border-charcoal/10 py-4 text-2xl font-semibold ${isActive(n.href) ? "text-orange" : ""}`}>
                  {n.label}
                  <span className="text-orange" aria-hidden>→</span>
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8 grid gap-3">
            <Btn href="/menu" arrow size="lg">Order Now</Btn>
            <Btn href={telLink} external variant="secondary" size="lg"><Phone className="size-4" /> {SITE.phoneDisplay}</Btn>
          </div>
          <p className="eyebrow mt-auto pt-10 text-center">{SITE.tagline} · {SITE.hours}</p>
        </nav>
      </div>
    </header>
  );
}
