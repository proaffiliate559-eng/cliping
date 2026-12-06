"use client";

import { useEffect, useRef, useState } from "react";
import { COMBO_ID, comboRegular, visibleItems } from "@/lib/menu";
import { useContent } from "@/lib/content/context";
import { inr } from "@/lib/site";
import { AddButton } from "@/components/add-button";
import { FloatingCart } from "@/components/mobile-order-bar";
import { Reveal } from "@/components/reveal";
import { MenuCard } from "@/components/menu-card";

export function MenuView() {
  const { menu, offers } = useContent();
  const items = visibleItems(menu);
  const CATEGORIES = menu.categories.filter((c) => items.some((i) => i.category === c.id));
  const [active, setActive] = useState(CATEGORIES[0]?.id ?? "");
  const tabsRef = useRef<HTMLDivElement>(null);
  const clickLock = useRef(false);

  // Scroll-spy: highlight the tab for the section in view.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        if (clickLock.current) return;
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-40% 0px -55% 0px" },
    );
    CATEGORIES.forEach((c) => {
      const el = document.getElementById(c.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu]);

  // Keep the active tab visible in the horizontal strip on mobile.
  useEffect(() => {
    const btn = tabsRef.current?.querySelector<HTMLElement>(`[data-tab="${active}"]`);
    btn?.scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
  }, [active]);

  const go = (id: string) => {
    setActive(id);
    clickLock.current = true;
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => (clickLock.current = false), 900);
  };

  return (
    <>
      <div className="sticky top-[84px] z-30 border-b border-ivory bg-cream/95 backdrop-blur-md md:top-[116px]">
        <div ref={tabsRef} className="container-x no-scrollbar flex gap-2 overflow-x-auto py-3" role="tablist" aria-label="Menu categories">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              data-tab={c.id}
              role="tab"
              aria-selected={active === c.id}
              onClick={() => go(c.id)}
              className={`shrink-0 rounded-full border px-4 py-[9px] text-sm font-semibold transition md:px-[22px] md:py-3 md:text-[15px] ${
                active === c.id ? "border-orange bg-orange text-white" : "border-ivory bg-white text-charcoal hover:border-orange hover:text-orange"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      <div className="container-x py-10 md:py-14">
        {offers.comboEnabled && <ComboStrip />}
        {CATEGORIES.map((c) => (
          <section key={c.id} id={c.id} className="scroll-mt-40 pt-10 first:pt-0 md:scroll-mt-52 md:pt-16" aria-labelledby={`${c.id}-title`}>
            <div className="mb-6 flex items-end justify-between gap-4 md:mb-8">
              <div>
                <h2 id={`${c.id}-title`} className="h2">{c.label}</h2>
                <p className="mt-1 text-muted">{c.blurb}</p>
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 md:gap-6 lg:grid-cols-4">
              {items.filter((m) => m.category === c.id).map((item, i) => (
                <Reveal key={item.id} delay={(i % 4) * 80}><MenuCard item={item} /></Reveal>
              ))}
            </div>
          </section>
        ))}
      </div>
      <FloatingCart />
    </>
  );
}

function ComboStrip() {
  const { menu, offers } = useContent();
  const regular = comboRegular(offers, menu);
  return (
    <div className="flex flex-col items-start gap-4 overflow-hidden rounded-[24px] bg-charcoal p-5 text-white sm:flex-row sm:items-center md:gap-6 md:p-6">
      <img src={offers.comboImage || "/figma/offer.jpg"} alt="" className="hidden size-20 shrink-0 rounded-2xl object-cover sm:block md:size-24" />
      <div className="min-w-0 flex-1">
        <span className="inline-block rounded-full bg-highlight px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.08em] text-charcoal">Combo deal</span>
        <p className="mt-2 text-lg font-extrabold leading-tight md:text-2xl">{offers.comboHeadline} <span className="text-orange">for just {inr(offers.comboPrice)}</span></p>
        <p className="mt-1 text-sm text-ui-grey">{offers.comboDescription} {regular > offers.comboPrice && <span className="line-through">{inr(regular)}</span>}</p>
      </div>
      <div className="shrink-0"><AddButton id={COMBO_ID} name={offers.comboName} /></div>
    </div>
  );
}
