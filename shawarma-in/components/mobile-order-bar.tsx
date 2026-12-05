"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, House, LayoutGrid, Phone, ShoppingBag, ShoppingCart, Tag } from "lucide-react";
import { useCart } from "@/lib/cart";
import { inr } from "@/lib/site";

/** Figma "Bottom Nav (sticky)": mobile-only tab bar with a cart pill in the middle. */
export function MobileOrderBar() {
  const pathname = usePathname();
  const cart = useCart();
  const [hash, setHash] = useState("");
  useEffect(() => {
    const sync = () => setHash(window.location.hash);
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [pathname]);

  const hasItems = cart.ready && cart.count > 0;
  const items = [
    { href: "/", label: "Home", Icon: House, active: pathname === "/" && hash !== "#offers" },
    { href: "/menu", label: "Menu", Icon: LayoutGrid, active: pathname === "/menu" },
    null,
    { href: "/#offers", label: "Offers", Icon: Tag, active: pathname === "/" && hash === "#offers" },
    { href: "/contact", label: "Contact", Icon: Phone, active: pathname === "/contact" },
  ];

  return (
    <nav
      aria-label="Quick links"
      className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between bg-white px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-3 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] md:hidden"
    >
      {items.map((it) =>
        it ? (
          <Link key={it.label} href={it.href} className={`flex flex-col items-center gap-1 text-[11px] ${it.active ? "font-bold text-orange" : "font-medium text-charcoal"}`}>
            <it.Icon className="size-[22px]" strokeWidth={it.active ? 2.2 : 1.8} />
            {it.label}
          </Link>
        ) : (
          <Link
            key="cart"
            href={hasItems ? "/order" : "/menu"}
            className="flex items-center gap-2 rounded-full bg-orange px-4 py-3 text-sm font-bold text-white active:scale-[0.98]"
            aria-label={hasItems ? `View cart, ${cart.count} items, ${inr(cart.total)}` : "Order now"}
          >
            <ShoppingCart className="size-[18px]" strokeWidth={2.2} />
            {hasItems ? `${cart.count} · ${inr(cart.total)}` : "Order"}
          </Link>
        ),
      )}
    </nav>
  );
}

export function FloatingCart() {
  const cart = useCart();
  if (!cart.ready || cart.count === 0) return null;
  return (
    <Link
      href="/order"
      className="fixed bottom-8 right-8 z-40 hidden items-center gap-3 rounded-full bg-orange py-3 pl-4 pr-6 font-bold text-white shadow-lift transition hover:-translate-y-1 hover:bg-orange-dark md:flex"
    >
      <span className="relative grid size-10 place-items-center rounded-full bg-white/20">
        <ShoppingBag className="size-5" />
        <span className="absolute -right-1 -top-1 grid min-w-5 place-items-center rounded-full bg-white px-1 text-[11px] font-bold leading-5 text-orange">{cart.count}</span>
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-xs font-medium text-white/80">{cart.count} item{cart.count > 1 ? "s" : ""}</span>
        <span>{inr(cart.total)}</span>
      </span>
      <ArrowRight className="size-5" />
    </Link>
  );
}
