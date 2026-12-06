import type { Metadata } from "next";
import { Heart, Leaf, Sparkles, Zap, Store, Armchair, Package } from "lucide-react";
import { Blob, Btn, PageHero, SectionHeading } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { getContent } from "@/lib/content/server";

export const metadata: Metadata = { title: "About", description: "The story of shawarma.in: authentic shawarma, fresh ingredients and Kerala roots." };

const VALUES = [
  { Icon: Leaf, title: "Fresh", text: "Chicken marinated daily, veggies chopped every morning, bread warmed to order." },
  { Icon: Sparkles, title: "Authentic", text: "Middle Eastern technique, slow-roasted on the spit, carved right in front of you." },
  { Icon: Heart, title: "Friendly", text: "A smile with every wrap. Our counter is a place to hang out, not just to queue." },
  { Icon: Zap, title: "Fast", text: "Hot food, quick service and delivery that doesn't keep you waiting." },
];

const PLACEHOLDER_ICONS = [Store, Armchair, Package];

export default async function AboutPage() {
  const { settings: SITE, gallery: g } = await getContent();
  const GALLERY = g.items.map((it, i) => ({ ...it, Icon: PLACEHOLDER_ICONS[i % 3] }));
  return (
    <>
      <PageHero eyebrow="Our Story" title="About Us" intro="Born in Changaramkulam. Built on one simple idea: real shawarma, real flavour." />

      <section className="relative overflow-hidden py-16 md:py-24">
        <div className="container-x grid items-center gap-10 md:grid-cols-2 md:gap-16">
          <Reveal>
            <p className="eyebrow">Authentic Shawarma</p>
            <h2 className="h2 mt-3">{g.storyTitle} {g.storyAccent && <span className="text-orange">{g.storyAccent}</span>}</h2>
            <div className="mt-5 space-y-4 text-charcoal/80">
              {g.storyParagraphs.filter(Boolean).map((t, i) => <p key={i}>{t}</p>)}
            </div>
            <Btn href="/menu" arrow className="mt-8">See the menu</Btn>
          </Reveal>
          <Reveal delay={120} className="relative">
            <div className="relative overflow-hidden rounded-[28px] shadow-lift">
              <img src={g.storyImage || "/images/delivery.jpg"} alt={g.storyImageAlt} className="aspect-[4/3] w-full object-cover md:aspect-square" loading="lazy" />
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
          <SectionHeading eyebrow="The crew" title={accentLast(g.teamTitle, 2)} intro={g.teamIntro} />
          <Reveal className="mt-10 overflow-hidden rounded-[28px] shadow-lift md:mt-14">
            <img src={g.teamImage || "/images/team.jpg"} alt={g.teamImageAlt} className="aspect-[4/3] w-full object-cover md:aspect-[16/9]" loading="lazy" />
          </Reveal>
        </div>
      </section>

      <section className="pb-16 md:pb-24">
        <div className="container-x">
          <SectionHeading eyebrow="Visit us" title={<>Inside <span className="text-orange">{SITE.name}</span></>} />
          <div className="mt-10 grid gap-4 sm:grid-cols-3 md:mt-14 md:gap-6">
            {GALLERY.map(({ title, Icon, src }, i) => (
              <Reveal key={`${title}-${i}`} delay={i * 90}>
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

/** Colour the last `n` words orange, as in the original headings. */
function accentLast(t: string, n: number) {
  const words = t.trim().split(/\s+/);
  if (words.length <= n) return t;
  return <>{words.slice(0, -n).join(" ")} <span className="text-orange">{words.slice(-n).join(" ")}</span></>;
}
