import { Bike, Clock, Flame, Heart, Leaf, MapPin, Phone, Smartphone, Star } from "lucide-react";
import { Btn, Chip, SectionHeading } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { ComboButton } from "@/components/combo-button";
import { comboRegular, visibleItems } from "@/lib/menu";
import { inr, telLink } from "@/lib/site";
import { getContent } from "@/lib/content/server";
import type { SiteContent } from "@/lib/content/schema";
import { HomeMenu } from "./home-menu";

export default async function Home() {
  const c = await getContent();
  return (
    <>
      <Hero c={c} />
      <HomeMenu />
      <WhyUs c={c} />
      {c.offers.comboEnabled && <Offer c={c} />}
      {c.home.appEnabled && <AppDownload c={c} />}
      {c.home.reviews.length > 0 && <Reviews c={c} />}
      <VisitUs c={c} />
    </>
  );
}

type P = { c: SiteContent };

function Hero({ c }: P) {
  const { home, menu } = c;
  const items = visibleItems(menu);
  const star = items.find((i) => i.id === home.featured[0]) ?? items[0];
  const firstCat = items.filter((m) => m.category === menu.categories[0]?.id);
  const from = Math.min(...(firstCat.length ? firstCat : items).map((m) => m.price));
  const stats = [
    { value: inr(from), label: "Starting price", star: false },
    { value: "30 min", label: "Fast delivery", star: false },
    { value: "24/7", label: "Always open", star: false },
  ];
  return (
    <section className="overflow-hidden bg-cream">
      <div className="container-x flex flex-col gap-5 pb-10 pt-7 md:flex-row-reverse md:items-center md:gap-16 md:pb-24 md:pt-[72px]">
        {/* Visual: Figma "Hero Visual" (orange disc + ring + round photo + floating cards) */}
        <div className="relative mx-auto aspect-square w-full max-w-[300px] shrink-0 md:max-w-[560px] md:basis-[44%] lg:basis-[560px]">
          <img src="/figma/orange-disc.svg" alt="" aria-hidden width={520} height={520} className="absolute left-0 top-0 size-full md:left-[3.57%] md:top-[3.57%] md:size-[92.86%]" />
          <img src="/figma/ring.webp" alt="" aria-hidden width={560} height={560} className="absolute inset-0 hidden size-full md:block" />
          <picture>
            <source media="(min-width: 768px)" srcSet={home.heroImage || "/figma/hero.webp"} />
            <img src={home.heroImageMobile || home.heroImage || "/figma/hero-mobile.webp"} alt={home.heroImageAlt} width={460} height={460}
              className="absolute left-[6%] top-[6%] size-[88%] rounded-full md:left-[8.93%] md:top-[8.93%] md:size-[82.14%]" fetchPriority="high" />
          </picture>
          {/* Float — Bestseller (desktop) */}
          {star && <div className="absolute -left-10 top-[67.8%] hidden items-center gap-3 rounded-[18px] bg-white py-3 pl-3.5 pr-[18px] shadow-lift md:flex">
            <span className="grid size-10 place-items-center rounded-xl bg-orange/15 text-orange"><Flame className="size-5" /></span>
            <span className="leading-tight">
              <span className="block text-[15px] font-bold">{star.name.replace(/^The /, "")}</span>
              <span className="text-[13px] font-medium text-muted">Bestseller · {inr(star.price)}</span>
            </span>
          </div>}
          {/* Float — Delivery */}
          <div className="absolute left-[58%] top-[86%] flex items-center gap-2 rounded-[14px] bg-white py-2 pl-3 pr-3.5 shadow-lift md:left-[64%] md:right-auto md:top-[10.7%] md:gap-3 md:rounded-[18px] md:py-3 md:pl-3.5 md:pr-[18px]">
            <span className="text-success md:grid md:size-10 md:place-items-center md:rounded-xl md:bg-success/15"><Bike className="size-[18px] md:size-5" /></span>
            <span className="whitespace-nowrap text-[13px] font-bold md:hidden">30 min delivery</span>
            <span className="hidden leading-tight md:block">
              <span className="block text-[15px] font-bold">30 min</span>
              <span className="text-[13px] font-medium text-muted">Hot delivery</span>
            </span>
          </div>
        </div>

        {/* Copy */}
        <div className="flex min-w-0 flex-1 flex-col items-start gap-5 md:gap-7">
          <Chip icon={<MapPin className="size-3.5 md:size-4" />}>
            <span className="md:hidden">{home.heroChipShort}</span>
            <span className="hidden md:inline">{home.heroChip}</span>
          </Chip>
          <h1 className="h1">{home.heroTitle1}{home.heroTitle2 && <><br /><span className="text-orange">{home.heroTitle2}</span></>}</h1>
          <p className="max-w-[540px] text-base leading-[1.55] text-muted md:text-[19px]">
            <span className="md:hidden">{home.heroTextShort || home.heroText}</span>
            <span className="hidden md:inline">{home.heroText}</span>
          </p>
          <div className="flex w-full gap-3 md:w-auto md:gap-4">
            <Btn href="/menu" className="flex-1 md:flex-none">Order Now</Btn>
            <Btn href="/menu" variant="outline" className="flex-1 md:flex-none"><span className="md:hidden">Menu</span><span className="hidden md:inline">Explore Menu</span></Btn>
          </div>
          <dl className="hidden gap-10 pt-3 md:flex">
            {stats.map((s) => (
              <div key={s.label} className="flex flex-col-reverse gap-1">
                <dt className="text-sm font-medium text-muted">{s.label}</dt>
                <dd className="flex items-center gap-1.5 text-[28px] font-extrabold leading-none">
                  {s.star && <Star className="size-[22px] fill-highlight text-highlight" />}{s.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

const FEATURE_ICON = { leaf: Leaf, flame: Flame, bike: Bike, clock: Clock, star: Star, heart: Heart } as const;
const FEATURE_TINT = ["bg-success/[0.12] text-success", "bg-orange/[0.12] text-orange", "bg-brown/[0.12] text-brown"];

function WhyUs({ c }: P) {
  const { home } = c;
  const features = home.features.map((f, i) => ({ ...f, Icon: FEATURE_ICON[f.icon], tint: FEATURE_TINT[i % 3] }));
  return (
    <section className="bg-cream py-10 md:py-24">
      <div className="container-x">
        <h2 className="text-[26px] font-bold md:hidden">{home.whyTitle}</h2>
        <SectionHeading className="hidden md:block" eyebrow={`Why ${c.settings.name}`} title={home.whyTitle} intro={home.whyIntro} />
        <div className="mt-4 grid gap-4 md:mt-12 md:grid-cols-3 md:gap-6">
          {features.map(({ Icon, tint, title, text, short }, i) => (
            <Reveal key={title} delay={i * 80} className="flex items-center gap-3.5 rounded-[18px] border border-ivory bg-white p-4 md:flex-col md:items-start md:gap-4 md:rounded-[24px] md:p-8">
              <span className={`grid shrink-0 place-items-center rounded-[14px] p-3 md:rounded-2xl md:p-3.5 ${tint}`}>
                <Icon className="size-[22px] md:size-7" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <h3 className="font-bold md:text-[22px]">{title}</h3>
                <p className="text-[13px] text-muted md:mt-4 md:text-base md:leading-normal">
                  <span className="md:hidden">{short || text}</span><span className="hidden md:inline">{text}</span>
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Offer({ c }: P) {
  const { offers } = c;
  return (
    <section id="offers" className="scroll-mt-28 bg-cream pb-10 md:scroll-mt-36 md:pb-24">
      <div className="container-x">
        <Reveal className="flex flex-col overflow-hidden rounded-[24px] bg-charcoal md:flex-row md:items-center md:gap-10 md:rounded-[32px] md:pl-16">
          <img src={offers.comboImage || "/figma/offer.jpg"} alt={offers.comboDescription || offers.comboName} width={520} height={380}
            className="h-[180px] w-full object-cover md:order-2 md:h-[380px] md:w-[43%] md:max-w-[520px]" loading="lazy" />
          <div className="flex flex-1 flex-col items-start gap-3 p-6 md:gap-5 md:px-0 md:py-14">
            <span className="rounded-full bg-highlight px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] text-charcoal md:px-3 md:py-1.5 md:text-[13px]">COMBO DEAL</span>
            <h2 className="text-[26px] font-extrabold leading-[1.2] text-white md:text-[44px] md:leading-[1.15]">
              {offers.comboHeadline}<br /><span className="text-orange">for just {inr(offers.comboPrice)}</span>
            </h2>
            <p className="hidden text-lg text-ui-grey md:block">
              {offers.comboNote} {comboRegular(offers, c.menu) > offers.comboPrice && <span className="line-through">{inr(comboRegular(offers, c.menu))}</span>}
            </p>
            <ComboButton />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function AppDownload({ c }: P) {
  const { home, settings } = c;
  const stores = [
    { href: settings.appStoreUrl, top: "Download on the", name: "App Store" },
    { href: settings.playStoreUrl, top: "Get it on", name: "Google Play" },
  ];
  return (
    <section className="bg-orange py-10 text-white md:py-20">
      <div className="container-x flex items-center justify-between gap-10">
        <div className="flex min-w-0 flex-1 flex-col items-start gap-4 md:gap-5">
          <p className="eyebrow hidden !text-white md:block">Order on the go</p>
          <h2 className="text-[26px] font-extrabold leading-[1.2] md:text-[44px] md:leading-[1.15]">
            <span className="md:hidden">{home.appTitleShort || home.appTitle}</span>
            <span className="hidden md:inline">{breakAfterComma(home.appTitle)}</span>
          </h2>
          <p className="text-[15px] leading-normal md:text-lg">
            <span className="md:hidden">{home.appTextShort || home.appText}</span>
            <span className="hidden md:inline">{home.appText}</span>
          </p>
          <div className="flex w-full gap-2.5 md:w-auto md:gap-4">
            {stores.map((s) => (
              <a key={s.name} href={s.href} className="flex flex-1 items-center justify-center gap-3 rounded-xl bg-charcoal py-3 transition hover:bg-black md:flex-none md:justify-start md:rounded-[14px] md:pl-5 md:pr-6">
                <Smartphone className="hidden size-6 md:block" />
                <span className="leading-tight">
                  <span className="hidden text-xs font-medium md:block">{s.top}</span>
                  <span className="text-[15px] font-bold md:text-xl">{s.name}</span>
                </span>
              </a>
            ))}
          </div>
        </div>
        <div className="hidden shrink-0 rounded-[40px] border border-white/30 bg-white/[0.12] p-12 lg:block">
          <img src={settings.logoWhite || "/figma/logo-white.svg"} alt={settings.name} width={280} height={200} className="h-[200px] w-auto" loading="lazy" />
        </div>
      </div>
    </section>
  );
}

function Reviews({ c }: P) {
  const { home } = c;
  return (
    <section className="bg-cream py-10 md:py-24">
      <div className="container-x">
        <SectionHeading eyebrow="Reviews" title={home.reviewsTitle} />
        <div className="mt-6 grid gap-5 md:mt-12 md:grid-cols-3 md:gap-6">
          {home.reviews.map((r, i) => (
            <Reveal key={`${r.name}-${i}`} delay={i * 100} as="article" className="flex flex-col gap-4 rounded-[24px] bg-white p-7 shadow-lift">
              <div className="flex gap-1" role="img" aria-label="5 out of 5 stars">
                {Array.from({ length: 5 }).map((_, k) => <Star key={k} className="size-[18px] fill-highlight text-highlight" aria-hidden />)}
              </div>
              <p className="flex-1 leading-[1.55]">{r.text}</p>
              <div className="flex items-center gap-3">
                <span className="grid size-10 place-items-center rounded-full bg-ivory font-bold text-brown">{r.name[0]}</span>
                <span className="leading-tight">
                  <span className="block text-[15px] font-bold">{r.name}</span>
                  <span className="text-[13px] font-medium text-muted">{r.source}</span>
                </span>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function VisitUs({ c }: P) {
  const { settings: s, home } = c;
  const rows = [
    { Icon: MapPin, text: s.address.replace(/,\s*India$/i, "") },
    { Icon: Clock, text: /always open/i.test(s.hours) ? `${s.hours} · 24 hours` : s.hours },
    { Icon: Phone, text: s.phoneDisplay },
  ];
  return (
    <section className="bg-beige py-10 md:py-24">
      <div className="container-x grid items-center gap-8 md:grid-cols-2 md:gap-12">
        <div className="h-[260px] overflow-hidden rounded-[24px] bg-ivory md:h-[360px]">
          <iframe src={s.mapEmbed} title={`Map: ${s.name}, ${s.area}`} className="h-full w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </div>
        <div className="flex flex-col items-start gap-5">
          <p className="eyebrow">Visit us</p>
          <h2 className="text-[32px] font-bold leading-[1.15] md:text-[44px]">{breakAfterComma(home.visitTitle)}</h2>
          {rows.map(({ Icon, text }) => (
            <p key={text} className="flex items-center gap-3 text-base font-medium md:text-lg"><Icon className="size-[22px] shrink-0 text-orange" />{text}</p>
          ))}
          <div className="flex flex-wrap gap-3 pt-2">
            <Btn href={s.mapLink} external>Get Directions</Btn>
            <Btn href={telLink(s.phone)} external variant="outline">Call Now</Btn>
          </div>
        </div>
      </div>
    </section>
  );
}

/** "Come hungry, leave happy." → line break after the first comma (matches the Figma layout). */
function breakAfterComma(t: string) {
  const i = t.indexOf(", ");
  return i < 0 ? t : <>{t.slice(0, i + 1)}<br />{t.slice(i + 2)}</>;
}
