import type { Metadata } from "next";
import { Clock, MapPin, Navigation, Phone } from "lucide-react";
import { Btn, PageHero } from "@/components/ui";
import { Reveal } from "@/components/reveal";
import { InstagramIcon, WhatsAppIcon } from "@/components/icons";
import { telLink, waLink } from "@/lib/site";
import { getContent } from "@/lib/content/server";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = { title: "Locations & Contact", description: "Find shawarma.in in Changaramkulam, Kerala. Always open. Call, WhatsApp or message us." };

export default async function ContactPage() {
  const { settings: SITE } = await getContent();
  const rows = [
    { Icon: MapPin, label: "Address", value: SITE.address, href: SITE.mapLink },
    { Icon: Clock, label: "Timings", value: SITE.hours },
    { Icon: Phone, label: "Phone", value: SITE.phoneDisplay, href: telLink(SITE.phone) },
    { Icon: InstagramIcon, label: "Instagram", value: SITE.instagramHandle, href: SITE.instagramUrl },
  ];
  return (
    <>
      <PageHero eyebrow="Find us" title="Locations" intro="Come hungry. We're always open." />

      <section id="locations" className="scroll-mt-28 md:scroll-mt-36 py-12 md:py-20">
        <div className="container-x grid gap-6 lg:grid-cols-[400px_1fr] lg:gap-8">
          <Reveal className="rounded-[24px] bg-white p-6 shadow-soft md:p-8">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-success/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-success">
              <span className="size-2 rounded-full bg-success" /> Open now
            </span>
            <h2 className="mt-4 text-2xl font-bold"><span className="text-orange">{SITE.name}</span></h2>
            <p className="text-charcoal/70">{SITE.area}, Kerala</p>
            <ul className="mt-6 space-y-4">
              {rows.map(({ Icon, label, value, href }) => (
                <li key={label} className="flex gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-orange/10 text-orange"><Icon className="size-5" /></span>
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-ui-grey">{label}</p>
                    {href ? <a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer" className="font-medium hover:text-orange">{value}</a> : <p className="font-medium">{value}</p>}
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <Btn href={telLink(SITE.phone)} external><Phone className="size-4" /> Call now</Btn>
              <a href={waLink(SITE.whatsapp, `Hi ${SITE.name}!`)} target="_blank" rel="noopener noreferrer"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 font-semibold text-white transition hover:-translate-y-0.5">
                <WhatsAppIcon /> WhatsApp
              </a>
              <Btn href={SITE.mapLink} external variant="secondary" className="sm:col-span-2 lg:col-span-1 xl:col-span-2"><Navigation className="size-4" /> Get directions</Btn>
            </div>
          </Reveal>
          <Reveal delay={100} className="min-h-[320px] overflow-hidden rounded-[24px] bg-ivory shadow-soft">
            <iframe
              title={`Map showing ${SITE.name} in ${SITE.area}, Kerala`}
              src={SITE.mapEmbed}
              className="h-full min-h-[320px] w-full border-0 md:min-h-[480px]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </Reveal>
        </div>
      </section>

      <section id="contact-form" className="scroll-mt-28 md:scroll-mt-36 bg-beige py-12 md:py-20">
        <div className="container-x grid gap-10 md:grid-cols-2 md:gap-16">
          <Reveal>
            <p className="eyebrow">Contact</p>
            <h2 className="h2 mt-3">Questions, catering or feedback? <span className="text-orange">We&apos;re listening.</span></h2>
            <p className="mt-4 text-charcoal/75">Planning a party, office lunch or event? Want to tell us how we did? Drop us a message and we&apos;ll get back to you quickly.</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Btn href={telLink(SITE.phone)} external variant="secondary"><Phone className="size-4" /> {SITE.phoneDisplay}</Btn>
            </div>
          </Reveal>
          <Reveal delay={100}><ContactForm whatsapp={SITE.whatsapp} /></Reveal>
        </div>
      </section>
    </>
  );
}
