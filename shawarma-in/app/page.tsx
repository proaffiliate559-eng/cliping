import { Bike, Clock, Flame, Leaf, MapPin, Phone, Smartphone, Star } from "lucide-react";
import { Btn, Chip, SectionHeading } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { ComboButton } from "@/components/combo-button";
import { COMBO, COMBO_HEADLINE, MENU, comboRegular, findItem } from "@/lib/menu";
import { SITE, inr, telLink } from "@/lib/site";
import { HomeMenu } from "./home-menu";

export default function Home() {
  return (
    <>
      <Hero />
      <HomeMenu />
      <WhyUs />
      <Offer />
      <AppDownload />
      <Reviews />
      <VisitUs />
    </>
  );
}

function Hero() {
  const classic = findItem("classic")!;
  const from = Math.min(...MENU.filter((m) => m.category === "shawarma").map((m) => m.price));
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
            <source media="(min-width: 768px)" srcSet="/figma/hero.webp" />
            <img src="/figma/hero-mobile.webp" alt="Classic chicken shawarma wrap, sliced open" width={460} height={460}
              className="absolute left-[6%] top-[6%] size-[88%] rounded-full md:left-[8.93%] md:top-[8.93%] md:size-[82.14%]" fetchPriority="high" />
          </picture>
          {/* Float — Bestseller (desktop) */}
          <div className="absolute -left-10 top-[67.8%] hidden items-center gap-3 rounded-[18px] bg-white py-3 pl-3.5 pr-[18px] shadow-lift md:flex">
            <span className="grid size-10 place-items-center rounded-xl bg-orange/15 text-orange"><Flame className="size-5" /></span>
            <span className="leading-tight">
              <span className="block text-[15px] font-bold">{classic.name.replace(/^The /, "")}</span>
              <span className="text-[13px] font-medium text-muted">Bestseller · {inr(classic.price)}</span>
            </span>
          </div>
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
            <span className="md:hidden">Changaramkulam</span>
            <span className="hidden md:inline">{SITE.tagline} · Changaramkulam</span>
          </Chip>
          <h1 className="h1">Good Food.<br /><span className="text-orange">Good Mood.</span></h1>
          <p className="max-w-[540px] text-base leading-[1.55] text-muted md:text-[19px]">
            <span className="md:hidden">Slow-roasted, wrapped fresh and loaded with our signature garlic toum.</span>
            <span className="hidden md:inline">Slow-roasted on the spit, wrapped fresh and loaded with our signature garlic toum. Order online and get it hot at your door in 30 minutes.</span>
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

function WhyUs() {
  const features = [
    { Icon: Leaf, tint: "bg-success/[0.12] text-success", title: "Fresh every day", text: "Marinated overnight and roasted fresh on the spit — never frozen.", short: "Marinated overnight, roasted fresh." },
    { Icon: Flame, tint: "bg-orange/[0.12] text-orange", title: "Signature garlic toum", text: "Our house-made creamy garlic sauce that keeps you coming back.", short: "House-made, creamy, addictive." },
    { Icon: Bike, tint: "bg-brown/[0.12] text-brown", title: "Hot & fast delivery", text: "Packed to stay hot and crisp, at your door in about 30 minutes.", short: "At your door in about 30 minutes." },
  ];
  return (
    <section className="bg-cream py-10 md:py-24">
      <div className="container-x">
        <h2 className="text-[26px] font-bold md:hidden">Simple. Bold. Friendly.</h2>
        <SectionHeading className="hidden md:block" eyebrow="Why shawarma.in" title="Simple. Bold. Friendly." intro="Everything we make starts with honest ingredients and ends with a smile." />
        <div className="mt-4 grid gap-4 md:mt-12 md:grid-cols-3 md:gap-6">
          {features.map(({ Icon, tint, title, text, short }, i) => (
            <Reveal key={title} delay={i * 80} className="flex items-center gap-3.5 rounded-[18px] border border-ivory bg-white p-4 md:flex-col md:items-start md:gap-4 md:rounded-[24px] md:p-8">
              <span className={`grid shrink-0 place-items-center rounded-[14px] p-3 md:rounded-2xl md:p-3.5 ${tint}`}>
                <Icon className="size-[22px] md:size-7" strokeWidth={2} />
              </span>
              <div className="min-w-0">
                <h3 className="font-bold md:text-[22px]">{title}</h3>
                <p className="text-[13px] text-muted md:mt-4 md:text-base md:leading-normal">
                  <span className="md:hidden">{short}</span><span className="hidden md:inline">{text}</span>
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Offer() {
  return (
    <section id="offers" className="scroll-mt-28 bg-cream pb-10 md:scroll-mt-36 md:pb-24">
      <div className="container-x">
        <Reveal className="flex flex-col overflow-hidden rounded-[24px] bg-charcoal md:flex-row md:items-center md:gap-10 md:rounded-[32px] md:pl-16">
          <img src={COMBO.image} alt="Shawarma rolls, loaded fries and a drink" width={520} height={380}
            className="h-[180px] w-full object-cover md:order-2 md:h-[380px] md:w-[43%] md:max-w-[520px]" loading="lazy" />
          <div className="flex flex-1 flex-col items-start gap-3 p-6 md:gap-5 md:px-0 md:py-14">
            <span className="rounded-full bg-highlight px-2.5 py-1 text-[11px] font-extrabold tracking-[0.08em] text-charcoal md:px-3 md:py-1.5 md:text-[13px]">COMBO DEAL</span>
            <h2 className="text-[26px] font-extrabold leading-[1.2] text-white md:text-[44px] md:leading-[1.15]">
              {COMBO_HEADLINE}<br /><span className="text-orange">for just {inr(COMBO.price)}</span>
            </h2>
            <p className="hidden text-lg text-ui-grey md:block">
              Perfect for sharing. Available all day, every day. <span className="line-through">{inr(comboRegular)}</span>
            </p>
            <ComboButton />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function AppDownload() {
  const stores = [
    { href: SITE.appStoreUrl, top: "Download on the", name: "App Store" },
    { href: SITE.playStoreUrl, top: "Get it on", name: "Google Play" },
  ];
  return (
    <section className="bg-orange py-10 text-white md:py-20">
      <div className="container-x flex items-center justify-between gap-10">
        <div className="flex min-w-0 flex-1 flex-col items-start gap-4 md:gap-5">
          <p className="eyebrow hidden !text-white md:block">Order on the go</p>
          <h2 className="text-[26px] font-extrabold leading-[1.2] md:text-[44px] md:leading-[1.15]">
            <span className="md:hidden">Order faster on the app</span>
            <span className="hidden md:inline">Your favourite shawarma,<br />one tap away.</span>
          </h2>
          <p className="text-[15px] leading-normal md:text-lg">
            <span className="md:hidden">Live tracking, saved favourites &amp; app-only offers.</span>
            <span className="hidden md:inline">Track orders live, save favourites and unlock app-only offers.</span>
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
          <img src="/figma/logo-white.svg" alt="shawarma.in" width={280} height={200} className="h-[200px] w-auto" loading="lazy" />
        </div>
      </div>
    </section>
  );
}

// PLACEHOLDER reviews: replace with real customer reviews (Google / Zomato) before launch.
const REVIEWS = [
  { name: "Arjun M.", source: "Google review", text: "Hands down the juiciest shawarma around. The garlic sauce is unreal and it's always fresh off the spit." },
  { name: "Fathima R.", source: "Google review", text: "Ordered at midnight and it arrived hot. The Spicy Special has real kick. Our family's new favourite." },
  { name: "Nikhil P.", source: "Zomato review", text: "Loaded fries plus a Classic is my go-to combo. Generous portions, friendly staff, great prices." },
];

function Reviews() {
  return (
    <section className="bg-cream py-10 md:py-24">
      <div className="container-x">
        <SectionHeading eyebrow="Reviews" title="Loved by shawarma lovers" />
        <div className="mt-6 grid gap-5 md:mt-12 md:grid-cols-3 md:gap-6">
          {REVIEWS.map((r, i) => (
            <Reveal key={r.name} delay={i * 100} as="article" className="flex flex-col gap-4 rounded-[24px] bg-white p-7 shadow-lift">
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

function VisitUs() {
  const rows = [
    { Icon: MapPin, text: "Changaramkulam, Malappuram, Kerala" },
    { Icon: Clock, text: `${SITE.hours} · 24 hours` },
    { Icon: Phone, text: SITE.phoneDisplay },
  ];
  return (
    <section className="bg-beige py-10 md:py-24">
      <div className="container-x grid items-center gap-8 md:grid-cols-2 md:gap-12">
        <div className="h-[260px] overflow-hidden rounded-[24px] bg-ivory md:h-[360px]">
          <iframe src={SITE.mapEmbed} title="Map: shawarma.in, Changaramkulam" className="h-full w-full border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </div>
        <div className="flex flex-col items-start gap-5">
          <p className="eyebrow">Visit us</p>
          <h2 className="text-[32px] font-bold leading-[1.15] md:text-[44px]">Come hungry,<br />leave happy.</h2>
          {rows.map(({ Icon, text }) => (
            <p key={text} className="flex items-center gap-3 text-base font-medium md:text-lg"><Icon className="size-[22px] shrink-0 text-orange" />{text}</p>
          ))}
          <div className="flex flex-wrap gap-3 pt-2">
            <Btn href={SITE.mapLink} external>Get Directions</Btn>
            <Btn href={telLink} external variant="outline">Call Now</Btn>
          </div>
        </div>
      </div>
    </section>
  );
}
