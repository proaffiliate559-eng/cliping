import type { Metadata } from "next";
import { Heart, Leaf, Sparkles, Zap, Store, Armchair, Package } from "lucide-react";
import { Blob, Btn, ConeMark, PageHero, SectionHeading } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { FoodArt } from "@/components/food-art";
import { TeamIllustration } from "@/components/illustrations";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "About", description: "The story of shawarma.in: authentic shawarma, fresh ingredients and Kerala roots." };

const VALUES = [
  { Icon: Leaf, title: "Fresh", text: "Chicken marinated daily, veggies chopped every morning, bread warmed to order." },
  { Icon: Sparkles, title: "Authentic", text: "Middle Eastern technique, slow-roasted on the spit, carved right in front of you." },
  { Icon: Heart, title: "Friendly", text: "A smile with every wrap. Our counter is a place to hang out, not just to queue." },
  { Icon: Zap, title: "Fast", text: "Hot food, quick service and delivery that doesn't keep you waiting." },
];

// PLACEHOLDER gallery: set `src` to real photos in /public/images when ready.
const GALLERY: { title: string; Icon: typeof Store; src?: string }[] = [
  { title: "Our storefront", Icon: Store },
  { title: "Inside the outlet", Icon: Armchair },
  { title: "Packed with care", Icon: Package },
];

export default function AboutPage() {
  return (
    <>
      <PageHero eyebrow="Our Story" title="About Us" intro="Born in Changaramkulam. Built on one simple idea: real shawarma, real flavour." />

      <section className="relative overflow-hidden py-16 md:py-24">
        <div className="container-x grid items-center gap-10 md:grid-cols-2 md:gap-16">
          <Reveal>
            <p className="eyebrow">Authentic Shawarma</p>
            <h2 className="h2 mt-3">A passion for the perfect wrap, <span className="text-orange">rooted in Kerala.</span></h2>
            <div className="mt-5 space-y-4 text-charcoal/80">
              <p>shawarma.in started with a craving we couldn&apos;t shake: shawarma the way it&apos;s meant to be. Juicy, slow-roasted chicken, carved fresh off the spit, wrapped warm with crisp veggies and a garlic sauce that people drive across town for.</p>
              <p>We&apos;re a Changaramkulam brand at heart. Kerala&apos;s love for bold spice and good company shapes everything we do, from our fiery Spicy Special to the late-night conversations at our counter.</p>
              <p>Every ingredient is prepped fresh every day. No shortcuts, no reheating, no compromises. Just good food and good mood.</p>
            </div>
            <Btn href="/menu" arrow className="mt-8">See the menu</Btn>
          </Reveal>
          <Reveal delay={120} className="relative">
            <Blob className="-right-10 -top-10 size-72 text-orange/15" />
            <div className="relative grid aspect-square place-items-center overflow-hidden rounded-[28px] bg-[radial-gradient(circle_at_50%_40%,#ffd9b0_0%,#f3a565_45%,#c45a17_100%)] shadow-lift">
              <ConeMark className="left-6 top-6 h-40 text-white/15" />
              <FoodArt art={{ kind: "wrap", variant: "classic" }} className="h-4/5 w-4/5" />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-beige py-16 md:py-24">
        <div className="container-x">
          <SectionHeading eyebrow="What we stand for" title={<>Our <span className="text-orange">values</span></>} />
          <div className="mt-10 grid grid-cols-2 gap-4 md:mt-14 md:grid-cols-4 md:gap-6">
            {VALUES.map(({ Icon, title, text }, i) => (
              <Reveal key={title} delay={i * 80} className="rounded-[20px] bg-white/70 p-5 shadow-soft md:p-7">
                <div className="grid size-12 place-items-center rounded-2xl bg-orange text-white md:size-14"><Icon className="size-6 md:size-7" strokeWidth={1.9} /></div>
                <h3 className="mt-4 text-lg font-semibold md:text-xl">{title}</h3>
                <p className="mt-1.5 text-[13px] text-charcoal/70 md:text-sm">{text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="py-16 md:py-24">
        <div className="container-x">
          <SectionHeading eyebrow="The crew" title={<>The people behind <span className="text-orange">every wrap</span></>} intro="Our team in their beige-and-orange best, carving, rolling and smiling all day long." />
          <Reveal className="mt-10 overflow-hidden rounded-[28px] shadow-lift md:mt-14">
            {/* Replace with: <img src="/images/team.jpg" alt="The shawarma.in team" className="w-full object-cover" /> */}
            <TeamIllustration className="h-auto w-full" />
          </Reveal>
        </div>
      </section>

      <section className="pb-16 md:pb-24">
        <div className="container-x">
          <SectionHeading eyebrow="Visit us" title={<>Inside <span className="text-orange">{SITE.name}</span></>} />
          <div className="mt-10 grid gap-4 sm:grid-cols-3 md:mt-14 md:gap-6">
            {GALLERY.map(({ title, Icon, src }, i) => (
              <Reveal key={title} delay={i * 90}>
                <figure className="group overflow-hidden rounded-[20px] bg-beige shadow-soft">
                  <div className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-[linear-gradient(135deg,#f6efe6,#ecd9bf)]">
                    {src ? <img src={src} alt={title} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" /> : (
                      <>
                        <Blob className="-right-16 -top-16 size-48 text-orange/15" />
                        <Icon className="size-14 text-orange/70" strokeWidth={1.4} />
                        <span className="absolute bottom-3 rounded-full bg-white/80 px-3 py-1 text-xs text-charcoal/60">Photo coming soon</span>
                      </>
                    )}
                  </div>
                  <figcaption className="p-4 font-semibold">{title}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
