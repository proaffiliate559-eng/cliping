"use client";

import { useEffect, useRef, useState } from "react";
import { CATEGORIES, COMBO, COMBO_PARTS, MENU, comboRegular, findItem, type CategoryId, type MenuItem } from "@/lib/menu";
import { inr } from "@/lib/site";
import { FoodImage } from "@/components/food-art";
import { AddButton } from "@/components/add-button";
import { FloatingCart } from "@/components/mobile-order-bar";
import { Reveal } from "@/components/reveal";
import { TagChip } from "@/components/ui";

export function MenuView() {
  const [active, setActive] = useState<CategoryId>("shawarma");
  const tabsRef = useRef<HTMLDivElement>(null);
  const clickLock = useRef(false);

  // Scroll-spy: highlight the tab for the section in view.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        if (clickLock.current) return;
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id as CategoryId);
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    CATEGORIES.forEach((c) => {
      const el = document.getElementById(c.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, []);

  // Keep the active tab visible in the horizontal strip on mobile.
  useEffect(() => {
    const btn = tabsRef.current?.querySelector<HTMLElement>(`[data-tab="${active}"]`);
    btn?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [active]);

  const go = (id: CategoryId) => {
    setActive(id);
    clickLock.current = true;
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => (clickLock.current = false), 900);
  };

  return (
    <>
      <div className="sticky top-16 z-30 border-b border-charcoal/5 bg-ivory/95 backdrop-blur-md md:top-[76px]">
        <div ref={tabsRef} className="container-x no-scrollbar flex gap-2 overflow-x-auto py-3" role="tablist" aria-label="Menu categories">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              data-tab={c.id}
              role="tab"
              aria-selected={active === c.id}
              onClick={() => go(c.id)}
              className={`h-11 shrink-0 rounded-full px-5 text-sm font-semibold transition md:px-6 md:text-[15px] ${
                active === c.id ? "bg-orange text-white shadow-orange" : "bg-beige text-charcoal hover:text-orange"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="container-x py-10 md:py-14">
        <ComboStrip />
        {CATEGORIES.map((c) => (
          <section key={c.id} id={c.id} className="scroll-mt-36 pt-10 first:pt-0 md:scroll-mt-44 md:pt-16" aria-labelledby={`${c.id}-title`}>
            <div className="mb-6 flex items-end justify-between gap-4 md:mb-8">
              <div>
                <h2 id={`${c.id}-title`} className="h2">{c.label}</h2>
                <p className="mt-1 text-charcoal/65">{c.blurb}</p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 md:gap-6 lg:grid-cols-3">
              {MENU.filter((m) => m.category === c.id).map((item, i) => (
                <Reveal key={item.id} delay={(i % 3) * 80}><MenuCard item={item} /></Reveal>
              ))}
            </div>
          </section>
        ))}
      </div>
      <FloatingCart />
    </>
  );
}

function MenuCard({ item }: { item: MenuItem }) {
  return (
    <article id={item.id} className="group flex h-full scroll-mt-40 gap-4 overflow-hidden rounded-[20px] bg-beige p-3 shadow-soft transition duration-300 hover:shadow-lift sm:flex-col sm:gap-0 sm:p-0 md:scroll-mt-48">
      <div className="relative size-28 shrink-0 overflow-hidden rounded-2xl sm:aspect-[4/3] sm:size-auto sm:w-full sm:rounded-none">
        <div className="h-full w-full transition duration-500 group-hover:scale-105"><FoodImage item={item} /></div>
        {item.tags && (
          <div className="absolute left-1.5 top-1.5 flex flex-wrap gap-1 sm:left-4 sm:top-4">
            {item.tags.map((t) => <TagChip key={t} tag={t} className="!px-2 !py-0.5 !text-[9px] sm:!px-2.5 sm:!py-1 sm:!text-[11px]" />)}
          </div>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col py-1 pr-1 sm:p-5">
        <h3 className="font-semibold leading-snug sm:text-lg">{item.name}</h3>
        <p className="mt-1 line-clamp-2 flex-1 text-[13px] text-charcoal/70 sm:line-clamp-none sm:text-sm">{item.description}</p>
        <div className="mt-3 flex items-center justify-between gap-2 sm:mt-5">
          <span className="text-lg font-bold text-orange sm:text-xl">{inr(item.price)}</span>
          <AddButton id={item.id} name={item.name} compact />
        </div>
      </div>
    </article>
  );
}

function ComboStrip() {
  const parts = COMBO_PARTS.map((id) => findItem(id)!);
  return (
    <div className="relative flex items-center gap-4 overflow-hidden rounded-[20px] bg-orange p-4 text-white shadow-orange md:gap-6 md:p-6">
      <div className="hidden shrink-0 -space-x-4 sm:flex">
        {parts.map((p) => (
          <div key={p.id} className="size-14 overflow-hidden rounded-full border-[3px] border-orange bg-beige md:size-20"><FoodImage item={p} position="50% 30%" /></div>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider">
          Combo deal <span className="rounded-full bg-alert px-2 py-0.5">Save {inr(comboRegular - COMBO.price)}</span>
        </p>
        <p className="mt-1 text-sm font-semibold sm:text-base md:text-lg">{COMBO.description}</p>
        <p className="text-sm text-white/85"><span className="font-bold text-white">{inr(COMBO.price)}</span> <span className="line-through">{inr(comboRegular)}</span></p>
      </div>
      <div className="shrink-0 [&_button]:bg-white [&_button]:text-orange [&_button]:shadow-none"><AddButton id={COMBO.id} name={COMBO.name} compact /></div>
    </div>
  );
}
