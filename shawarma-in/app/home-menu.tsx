"use client";

import Link from "next/link";
import { useState } from "react";
import { MenuCard } from "@/components/menu-card";
import { Btn } from "@/components/ui";
import { isVeg, visibleItems, type MenuItem } from "@/lib/menu";
import { useContent } from "@/lib/content/context";

// Short labels for the built-in categories on small screens (Figma mobile tabs).
const SHORT: Record<string, string> = { shawarma: "Rolls", fries: "Fries", sides: "Sides", drinks: "Drinks" };
const LONG: Record<string, string> = { shawarma: "Shawarma Rolls", fries: "Loaded Fries", sides: "Sides" };

/** Figma "Bestsellers" section: category tabs + 4 menu cards (3 on mobile). */
export function HomeMenu() {
  const { menu, home } = useContent();
  const all = visibleItems(menu);
  const tabs = [
    { id: "all", label: "All", short: "All" },
    ...menu.categories
      .filter((c) => all.some((i) => i.category === c.id))
      .map((c) => ({ id: c.id, label: LONG[c.id] ?? c.label, short: SHORT[c.id] ?? c.label })),
  ];
  if (all.some(isVeg)) tabs.splice(tabs.length - (tabs.at(-1)?.id === "drinks" ? 1 : 0), 0, { id: "veg", label: "Veg", short: "Veg" });

  const [tab, setTab] = useState("all");
  const itemsFor = (t: string): MenuItem[] => {
    if (t === "all") {
      const picked = home.featured.map((id) => all.find((i) => i.id === id)).filter((i): i is MenuItem => !!i);
      return (picked.length ? picked : all).slice(0, 4);
    }
    if (t === "veg") return all.filter(isVeg).slice(0, 4);
    return all.filter((m) => m.category === t).slice(0, 4);
  };
  const items = itemsFor(tab);
  return (
    <section className="bg-beige py-10 md:py-24">
      <div className="container-x">
        {/* Mobile heading */}
        <div className="flex items-center justify-between md:hidden">
          <h2 className="text-[26px] font-bold">Bestsellers</h2>
          <Link href="/menu" className="text-sm font-bold text-orange">See all →</Link>
        </div>
        {/* Desktop heading */}
        <div className="hidden text-center md:block">
          <p className="eyebrow">{home.menuEyebrow}</p>
          <h2 className="h2 mt-3">{home.menuTitle}</h2>
          <p className="mx-auto mt-3 max-w-[640px] text-lg text-muted">{home.menuIntro}</p>
        </div>

        <div className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:mt-12 md:justify-center md:gap-3 md:px-0" role="tablist" aria-label="Filter bestsellers">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`shrink-0 rounded-full border px-4 py-[9px] text-sm font-semibold transition md:px-[22px] md:py-3 md:text-[15px] ${
                tab === t.id ? "border-orange bg-orange text-white" : "border-ivory bg-white text-charcoal hover:border-orange hover:text-orange"
              }`}
            >
              <span className="md:hidden">{t.short}</span><span className="hidden md:inline">{t.label}</span>
            </button>
          ))}
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2 md:mt-12 md:gap-6 lg:grid-cols-4">
          {items.map((item, i) => (
            <div key={item.id} className={i === 3 ? "max-sm:hidden" : ""}><MenuCard item={item} /></div>
          ))}
        </div>

        <div className="mt-12 hidden justify-center md:flex">
          <Btn href="/menu" variant="outline">View Full Menu</Btn>
        </div>
      </div>
    </section>
  );
}
