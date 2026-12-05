"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ShoppingBag } from "lucide-react";
import { useCart } from "@/lib/cart";
import { inr } from "@/lib/site";

/** Sticky bottom CTA on mobile (all pages except checkout). On desktop the menu page shows FloatingCart instead. */
export function MobileOrderBar() {
  const pathname = usePathname();
  const cart = useCart();
  if (pathname === "/order") return null;
  const hasItems = cart.ready && cart.count > 0;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-charcoal/5 bg-ivory/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md md:hidden">
      <Link
        href={hasItems ? "/order" : "/menu"}
        className="flex h-14 w-full items-center justify-between rounded-full bg-orange px-6 font-semibold text-white shadow-orange active:scale-[0.99]"
      >
        {hasItems ? (
          <>
            <span className="flex items-center gap-2">
              <span className="relative">
                <ShoppingBag className="size-5" />
                <span className="absolute -right-2 -top-2 grid min-w-4 place-items-center rounded-full bg-white px-1 text-[10px] font-bold leading-4 text-orange">{cart.count}</span>
              </span>
              <span className="ml-1">{inr(cart.total)}</span>
            </span>
            <span className="flex items-center gap-1.5">View Cart <ArrowRight className="size-5" /></span>
          </>
        ) : (
          <span className="flex w-full items-center justify-center gap-2 text-base">Order Now <ArrowRight className="size-5" /></span>
        )}
      </Link>
    </div>
  );
}

export function FloatingCart() {
  const cart = useCart();
  if (!cart.ready || cart.count === 0) return null;
  return (
    <Link
      href="/order"
      className="fixed bottom-8 right-8 z-40 hidden items-center gap-3 rounded-full bg-orange py-3 pl-4 pr-6 font-semibold text-white shadow-lift transition hover:-translate-y-1 hover:bg-orange-dark md:flex"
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
