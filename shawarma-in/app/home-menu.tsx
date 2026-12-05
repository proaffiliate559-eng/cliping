"use client";

import Link from "next/link";
import { useState } from "react";
import { MenuCard } from "@/components/menu-card";
import { Btn } from "@/components/ui";
import { MENU, findItem, isVeg, type MenuItem } from "@/lib/menu";

const TABS = [
  { id: "all", label: "All", short: "All" },
  { id: "shawarma", label: "Shawarma Rolls", short: "Rolls" },
  { id: "fries", label: "Loaded Fries", short: "Fries" },
  { id: "sides", label: "Sides", short: "Sides" },
  { id: "veg", label: "Veg", short: "Veg" },
  { id: "drinks", label: "Drinks", short: "Drinks" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const FEATURED = ["classic", "spicy", "bbq", "loaded-fries"];

function itemsFor(tab: TabId): MenuItem[] {
  if (tab === "all") return FEATURED.map((id) => findItem(id)!);
  if (tab === "veg") return MENU.filter(isVeg).slice(0, 4);
  return MENU.filter((m) => m.category === tab).slice(0, 4);
}

/** Figma "Bestsellers" section: category tabs + 4 menu cards (3 on mobile). */
export function HomeMenu() {
  const [tab, setTab] = useState<TabId>("all");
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
          <p className="eyebrow">Our menu</p>
          <h2 className="h2 mt-3">Crowd favourites, fresh off the spit</h2>
          <p className="mx-auto mt-3 max-w-[640px] text-lg text-muted">Hand-picked bestsellers our regulars can&apos;t stop ordering.</p>
        </div>

        <div className="no-scrollbar -mx-5 mt-5 flex gap-2 overflow-x-auto px-5 md:mx-0 md:mt-12 md:justify-center md:gap-3 md:px-0" role="tablist" aria-label="Filter bestsellers">
          {TABS.map((t) => (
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
