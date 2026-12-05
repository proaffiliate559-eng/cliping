import Link from "next/link";
import { ArrowRight, Bike, Clock, Droplets, Flame, MapPin, Quote } from "lucide-react";
import { Blob, Btn, ConeMark, SectionHeading, Stars, TagChip } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { FoodArt, FoodImage } from "@/components/food-art";
import { AddButton } from "@/components/add-button";
import { ComboButton } from "@/components/combo-button";
import { AppleIcon, InstagramIcon, PlayIcon } from "@/components/icons";
import { BESTSELLERS, COMBO, COMBO_PARTS, MENU, comboRegular, findItem, type Art } from "@/lib/menu";
import { SITE, inr } from "@/lib/site";

export default function Home() {
  return (
    <>
      <Hero />
      <Bestsellers />
      <WhyUs />
      <Offer />
      <Drinks />
      <Reviews />
      <AppDownload />
      <Instagram />
    </>
  );
}

function Hero() {
  const classic = findItem("classic")!;
  return (
    <section className="relative overflow-hidden bg-charcoal text-white">
      {/* Warm "food photography" backdrop: swap for a real photo by adding a bg image here. */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_45%,#8a3a0b_0%,#4a2310_35%,#1c1612_75%)]" aria-hidden />
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_15%_110%,rgb(247_94_1/0.35),transparent_45%)]" aria-hidden />
      <ConeMark className="-left-6 top-10 h-[420px] text-white/[0.04]" />
      <Blob className="-right-40 -bottom-56 size-[34rem] rotate-180 text-orange/20" />

      <div className="container-x relative grid items-center gap-6 pb-12 pt-10 md:grid-cols-2 md:gap-10 md:pb-24 md:pt-20 lg:min-h-[640px]">
        <div className="order-2 md:order-1">
          <p className="eyebrow mb-4 text-highlight">{SITE.tagline}</p>
          {/* Mobile headline */}
          <h1 className="h1 md:hidden">
            Your shawarma fix <span className="text-orange">starts here.</span>
          </h1>
          {/* Desktop headline */}
          <h1 className="h1 hidden md:block">
            Real Shawarma.<br /><span className="text-orange">Real Flavour.</span>
          </h1>
          <p className="mt-4 max-w-md text-base text-white/80 md:mt-6 md:text-lg">Freshly carved. Boldly seasoned. Made for you.</p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row md:mt-9">
            <Btn href="/menu" arrow size="lg">Explore Menu</Btn>
            <Btn href="/order" variant="ghost-light" size="lg">Order Now</Btn>
          </div>
          <div className="mt-8 flex items-center gap-6 text-sm text-white/70 md:mt-12">
            <div className="flex items-center gap-2">
              <MapPin className="size-5 text-orange" />
              <span><strong className="text-white">Changaramkulam</strong>, Kerala</span>
            </div>
            <span className="h-5 w-px bg-white/20" />
            <div className="flex items-center gap-2">
              <Clock className="size-5 text-orange" />
              <span><strong className="text-white">{SITE.hours}</strong></span>
            </div>
          </div>
        </div>

        <div className="relative order-1 mx-auto w-full max-w-[300px] sm:max-w-[380px] md:order-2 md:max-w-[520px]">
          <div className="absolute inset-[8%] rounded-full bg-orange/30 blur-3xl" aria-hidden />
          <div className="relative aspect-square rounded-full bg-[radial-gradient(circle_at_50%_45%,#ffd9b0_0%,#f3a565_40%,#c45a17_75%,transparent_76%)]">
            <div className="animate-float absolute inset-0">
              {classic.image
                ? <img src={classic.image} alt={classic.name} className="h-full w-full rounded-full object-cover" />
                : <FoodArt art={classic.art} className="h-full w-full drop-shadow-2xl" />}
            </div>
          </div>
          <div className="absolute -left-2 bottom-6 rounded-2xl bg-white px-4 py-3 text-charcoal shadow-lift md:-left-6 md:bottom-12">
            <p className="text-xs font-medium text-charcoal/60">The Classic</p>
            <p className="text-xl font-bold text-orange">{inr(classic.price)}</p>
          </div>
          <div className="absolute -right-1 top-4 rotate-6 rounded-full bg-highlight px-4 py-2 text-xs font-bold uppercase tracking-wider text-charcoal shadow-soft md:right-0 md:top-10">
            Freshly carved
          </div>
        </div>
      </div>
    </section>
  );
}

function Bestsellers() {
  return (
    <section className="relative overflow-hidden py-16 md:py-24">
      <Blob className="-left-40 -top-40 size-96 -scale-x-100 text-orange/10" />
      <div className="container-x relative">
        <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <SectionHeading align="left" eyebrow="Bestsellers" title={<>The ones everyone <span className="text-orange">comes back for</span></>} />
          <Link href="/menu" className="group inline-flex items-center gap-1.5 font-semibold text-orange">
            View full menu <ArrowRight className="size-4 transition group-hover:translate-x-1" />
          </Link>
        </div>
        <div className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 md:mx-0 md:mt-12 md:grid md:grid-cols-3 md:gap-7 md:overflow-visible md:px-0">
          {BESTSELLERS.map((b, i) => {
            const item = findItem(b.id)!;
            return (
              <Reveal key={b.id} delay={i * 100} className="w-[78%] shrink-0 snap-start sm:w-[46%] md:w-auto">
                <article className="group flex h-full flex-col overflow-hidden rounded-[20px] bg-beige shadow-soft transition duration-300 hover:-translate-y-1.5 hover:shadow-lift">
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <div className="h-full w-full transition duration-500 group-hover:scale-105"><FoodImage item={item} /></div>
                    {item.tags?.[0] && <TagChip tag={item.tags[0]} className="absolute left-4 top-4" />}
                  </div>
                  <div className="flex flex-1 flex-col p-5 md:p-6">
                    <h3 className="text-xl font-semibold">{b.title}</h3>
                    <p className="mt-1.5 flex-1 text-sm text-charcoal/70">{b.blurb}</p>
                    <div className="mt-5 flex items-center justify-between">
                      <span className="text-2xl font-bold text-orange">{inr(item.price)}</span>
                      <Link href={`/menu#${item.id}`} aria-label={`See ${b.title} on the menu`}
                        className="grid size-12 place-items-center rounded-full bg-orange text-white shadow-orange transition group-hover:bg-orange-dark hover:-translate-y-0.5">
                        <ArrowRight className="size-5" strokeWidth={2.4} />
                      </Link>
                    </div>
                  </div>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function WhyUs() {
  const features = [
    { Icon: Flame, title: "Freshly Carved", text: "Sliced straight off the spit for every order. Never pre-cut, never reheated." },
    { Icon: Droplets, title: "Signature Sauces", text: "Creamy garlic toum, spicy mayo and smoky BBQ, made in-house daily." },
    { Icon: Bike, title: "Fast Delivery", text: "Hot, sealed and at your door quickly across Changaramkulam." },
    { Icon: Clock, title: "Always Open", text: "Late-night craving or lunch rush, we're carving whenever you're hungry." },
  ];
  return (
    <section className="relative overflow-hidden bg-beige py-16 md:py-24">
      <ConeMark className="-right-6 bottom-0 h-80 text-orange/[0.06]" />
      <div className="container-x relative">
        <SectionHeading eyebrow="Why shawarma.in" title={<>Simple food, <span className="text-orange">done right</span></>} intro="No shortcuts. Just honest shawarma made the way it should be." />
        <div className="mt-10 grid grid-cols-2 gap-4 md:mt-14 md:grid-cols-4 md:gap-6">
          {features.map(({ Icon, title, text }, i) => (
            <Reveal key={title} delay={i * 80} className="rounded-[20px] bg-white/70 p-5 text-center shadow-soft md:p-7">
              <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-orange/10 text-orange md:size-16">
                <Icon className="size-7 md:size-8" strokeWidth={1.8} />
              </div>
              <h3 className="mt-4 font-semibold md:text-lg">{title}</h3>
              <p className="mt-1.5 text-[13px] text-charcoal/70 md:text-sm">{text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Offer() {
  const parts = COMBO_PARTS.map((id) => findItem(id)!);
  const save = comboRegular - COMBO.price;
  return (
    <section className="py-16 md:py-24">
      <div className="container-x">
        <Reveal className="relative overflow-hidden rounded-[28px] bg-orange px-6 py-10 text-white md:px-14 md:py-14">
          <Blob className="-right-24 -top-24 size-80 text-white/10" />
          <Blob className="-bottom-40 -left-32 size-96 rotate-180 text-black/10" />
          <div className="relative grid items-center gap-8 md:grid-cols-2">
            <div>
              <span className="inline-flex items-center rounded-full bg-alert px-3 py-1 text-xs font-bold uppercase tracking-wider">Save {inr(save)}</span>
              <p className="eyebrow mt-5 text-white/85">Combo Deal</p>
              <h2 className="h1 mt-2 text-[clamp(2rem,1.4rem+2.6vw,3.25rem)]">Wrap. Fries. Sip.<br />All for {inr(COMBO.price)}.</h2>
              <p className="mt-3 max-w-md text-white/85">{parts.map((p) => p.name).join(" + ")}. <span className="line-through opacity-75">{inr(comboRegular)}</span></p>
              <ComboButton className="mt-7" />
            </div>
            <div className="relative mx-auto flex h-56 w-full max-w-md items-end justify-center md:h-72">
              <div className="absolute bottom-2 h-10 w-4/5 rounded-[50%] bg-black/15 blur-md" />
              <FoodArt art={parts[2].art} className="relative -mr-10 h-[70%] -rotate-6" />
              <FoodArt art={parts[0].art} className="relative z-10 h-full" />
              <FoodArt art={parts[1].art} className="relative -ml-10 h-[65%]" />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const DRINK_TINT: Record<string, string> = {
  "chocolate-shake": "bg-[#e9d3c1]", "strawberry-shake": "bg-[#f8d9e2]", "orange-juice": "bg-[#fde3bd]", "mint-mojito": "bg-[#dcebc8]", lemonade: "bg-[#faefc0]",
};

function Drinks() {
  const drinks = MENU.filter((m) => m.category === "drinks");
  return (
    <section className="relative overflow-hidden pb-16 md:pb-24">
      <div className="container-x">
        <SectionHeading align="left" eyebrow="Shakes & Mojitos" title={<>Something cool <span className="text-orange">on the side</span></>} />
        <div className="no-scrollbar -mx-5 mt-8 flex snap-x gap-4 overflow-x-auto px-5 pb-4 md:mx-0 md:grid md:grid-cols-5 md:gap-5 md:overflow-visible md:px-0">
          {drinks.map((d, i) => (
            <Reveal key={d.id} delay={i * 70} className="w-40 shrink-0 snap-start md:w-auto">
              <div className="group rounded-[20px] bg-beige p-4 text-center shadow-soft transition hover:-translate-y-1 hover:shadow-lift">
                <div className={`mx-auto grid aspect-square w-full place-items-center rounded-full ${DRINK_TINT[d.id]}`}>
                  {d.image
                    ? <img src={d.image} alt={d.name} className="h-full w-full rounded-full object-cover" loading="lazy" />
                    : <FoodArt art={d.art} className="h-[88%] w-[88%] transition duration-500 group-hover:-rotate-6 group-hover:scale-105" />}
                </div>
                <h3 className="mt-3 text-sm font-semibold md:text-base">{d.name}</h3>
                <p className="mt-0.5 font-bold text-orange">{inr(d.price)}</p>
                <div className="mt-3 flex justify-center"><AddButton id={d.id} name={d.name} compact /></div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

// PLACEHOLDER reviews: replace with real customer reviews before launch.
const REVIEWS = [
  { name: "Arjun M.", place: "Changaramkulam", text: "Hands down the juiciest shawarma around. The garlic sauce is unreal and it's always fresh off the spit.", n: 5 },
  { name: "Fathima R.", place: "Edappal", text: "Ordered at midnight and it arrived hot. The Spicy Special has real kick. Our family's new favourite.", n: 5 },
  { name: "Nikhil P.", place: "Kuttippuram", text: "Truffle Royale fries plus a Classic is my go-to combo. Generous portions, friendly staff, great prices.", n: 5 },
];

function Reviews() {
  return (
    <section className="relative overflow-hidden bg-beige py-16 md:py-24">
      <Blob className="-right-32 -top-32 size-96 text-orange/10" />
      <div className="container-x relative">
        <SectionHeading eyebrow="Reviews" title={<>Good food. <span className="text-orange">Good mood.</span></>} intro="Here's what our regulars say." />
        <div className="mt-10 grid gap-5 md:mt-14 md:grid-cols-3 md:gap-7">
          {REVIEWS.map((r, i) => (
            <Reveal key={r.name} delay={i * 100} as="article" className="relative rounded-[20px] bg-white p-6 shadow-soft md:p-8">
              <Quote className="absolute right-6 top-6 size-10 text-orange/15" />
              <Stars n={r.n} />
              <p className="mt-4 text-charcoal/85">&ldquo;{r.text}&rdquo;</p>
              <div className="mt-6 flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-full bg-orange/10 font-bold text-orange">{r.name[0]}</span>
                <div>
                  <p className="font-semibold">{r.name}</p>
                  <p className="text-sm text-ui-grey">{r.place}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function AppDownload() {
  const preview = ["classic", "truffle-royale", "chocolate-shake"].map((id) => findItem(id)!);
  return (
    <section className="relative overflow-hidden py-16 md:py-24">
      <div className="container-x">
        <div className="relative overflow-hidden rounded-[28px] bg-charcoal px-6 pt-10 text-white md:px-14 md:pt-0">
          <Blob className="-left-24 -top-24 size-80 -scale-x-100 text-orange/25" />
          <div className="relative grid items-center gap-10 md:grid-cols-2">
            <Reveal className="md:py-16">
              <p className="eyebrow">Get the app</p>
              <h2 className="h2 mt-3 md:text-4xl">Your favourite shawarma, <span className="text-orange">one tap away.</span></h2>
              <p className="mt-3 max-w-md text-white/70">Reorder in seconds, track your delivery live and unlock app-only deals.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a href={SITE.appStoreUrl} className="flex h-14 items-center gap-3 rounded-2xl border border-white/20 bg-black px-5 transition hover:-translate-y-0.5 hover:border-white/50">
                  <AppleIcon className="size-7" />
                  <span className="text-left leading-tight"><span className="block text-[10px] uppercase tracking-wide text-white/70">Download on the</span><span className="text-lg font-semibold">App Store</span></span>
                </a>
                <a href={SITE.playStoreUrl} className="flex h-14 items-center gap-3 rounded-2xl border border-white/20 bg-black px-5 transition hover:-translate-y-0.5 hover:border-white/50">
                  <PlayIcon className="size-6" />
                  <span className="text-left leading-tight"><span className="block text-[10px] uppercase tracking-wide text-white/70">Get it on</span><span className="text-lg font-semibold">Google Play</span></span>
                </a>
              </div>
            </Reveal>
            {/* Phone mockup */}
            <div className="relative mx-auto w-[240px] md:mt-12 md:w-[270px]">
              <div className="rounded-t-[2.6rem] border-[10px] border-b-0 border-[#0f0f0f] bg-ivory px-4 pb-6 pt-8 shadow-lift">
                <div className="absolute left-1/2 top-3 h-5 w-20 -translate-x-1/2 rounded-full bg-[#0f0f0f]" />
                <img src="/logo.svg" alt="" className="h-7 w-auto" />
                <p className="mt-4 text-[11px] font-medium text-charcoal/60">Hi there 👋</p>
                <p className="text-lg font-bold leading-tight text-charcoal">Hungry? Let&apos;s fix that.</p>
                <div className="mt-3 rounded-2xl bg-orange p-3 text-white">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-white/80">Combo deal</p>
                  <p className="text-sm font-bold">Wrap + Fries + Sip {inr(COMBO.price)}</p>
                </div>
                <div className="mt-3 space-y-2">
                  {preview.map((p) => (
                    <div key={p.id} className="flex items-center gap-3 rounded-xl bg-beige p-2">
                      <div className="size-11 shrink-0 overflow-hidden rounded-lg"><FoodImage item={p} /></div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-charcoal">{p.name}</p>
                        <p className="text-xs font-bold text-orange">{inr(p.price)}</p>
                      </div>
                      <span className="grid size-6 place-items-center rounded-full bg-orange text-sm font-bold text-white">+</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const IG_TILES: { art: Art; bg: string }[] = [
  { art: { kind: "wrap", variant: "classic" }, bg: "bg-[#f3a565]" },
  { art: { kind: "fries", variant: "loaded" }, bg: "bg-beige" },
  { art: { kind: "drink", variant: "mojito" }, bg: "bg-[#dcebc8]" },
  { art: { kind: "nuggets" }, bg: "bg-[#fde3bd]" },
  { art: { kind: "wrap", variant: "spicy" }, bg: "bg-charcoal" },
  { art: { kind: "drink", variant: "strawberry" }, bg: "bg-[#f8d9e2]" },
];

function Instagram() {
  return (
    <section className="pb-16 md:pb-24">
      <div className="container-x">
        <div className="flex flex-col items-center text-center">
          <p className="eyebrow">Follow the flavour</p>
          <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer" className="h2 mt-2 inline-flex items-center gap-2 hover:text-orange">
            <InstagramIcon className="size-7 text-orange" /> {SITE.instagramHandle}
          </a>
        </div>
        <div className="mt-8 grid grid-cols-3 gap-2 md:mt-10 md:grid-cols-6 md:gap-4">
          {IG_TILES.map((t, i) => (
            <Reveal key={i} delay={i * 60}>
              <a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer" aria-label={`Instagram post ${i + 1}`}
                className={`group relative grid aspect-square place-items-center overflow-hidden rounded-xl md:rounded-2xl ${t.bg}`}>
                <FoodArt art={t.art} className="h-[80%] w-[80%] transition duration-500 group-hover:scale-110" />
                <span className="absolute inset-0 grid place-items-center bg-orange/80 text-white opacity-0 transition group-hover:opacity-100">
                  <InstagramIcon className="size-8" />
                </span>
              </a>
            </Reveal>
          ))}
        </div>
        <div className="mt-8 flex justify-center">
          <Btn href={SITE.instagramUrl} external variant="secondary" arrow>Follow us</Btn>
        </div>
      </div>
    </section>
  );
}
