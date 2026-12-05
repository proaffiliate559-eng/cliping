import Link from "next/link";
import { Clock, MapPin, Phone } from "lucide-react";
import { LEGAL, NAV, SITE, telLink, waLink } from "@/lib/site";
import { FacebookIcon, InstagramIcon, WhatsAppIcon, YoutubeIcon } from "./icons";
import { Blob } from "./ui";

export function Footer() {
  const socials = [
    { href: SITE.instagramUrl, label: "Instagram", Icon: InstagramIcon },
    { href: waLink(), label: "WhatsApp", Icon: WhatsAppIcon },
    { href: SITE.facebookUrl, label: "Facebook", Icon: FacebookIcon },
    { href: SITE.youtubeUrl, label: "YouTube", Icon: YoutubeIcon },
  ];
  return (
    <footer className="relative overflow-hidden bg-charcoal text-white">
      <Blob className="-right-32 -top-40 size-96 text-orange/10" />
      <div className="container-x relative grid gap-10 py-14 md:grid-cols-12 md:py-20">
        <div className="md:col-span-4">
          <Link href="/" className="inline-block p-2 -m-2" aria-label="shawarma.in home">
            <img src="/logo.svg" alt="shawarma.in" width={142} height={100} className="h-24 w-auto" />
          </Link>
          <p className="eyebrow mt-6 flex items-center gap-3"><span className="h-px w-6 bg-orange" />{SITE.tagline}<span className="h-px w-6 bg-orange" /></p>
          <p className="mt-2 text-2xl font-semibold">{SITE.brandLine}</p>
          <div className="mt-6 flex gap-3">
            {socials.map(({ href, label, Icon }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
                className="grid size-11 place-items-center rounded-full border border-white/15 text-white/80 transition hover:-translate-y-0.5 hover:border-orange hover:bg-orange hover:text-white">
                <Icon />
              </a>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 md:col-span-4">
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-ui-grey">Explore</h3>
            <ul className="mt-4 space-y-3">
              {[...NAV, { href: "/order", label: "Order Online" }].map((n) => (
                <li key={n.href}><Link href={n.href} className="text-white/80 transition hover:text-orange">{n.label}</Link></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-ui-grey">Legal</h3>
            <ul className="mt-4 space-y-3">
              {LEGAL.map((n) => (
                <li key={n.href}><Link href={n.href} className="text-white/80 transition hover:text-orange">{n.label}</Link></li>
              ))}
            </ul>
          </div>
        </div>

        <div className="md:col-span-4">
          <h3 className="text-sm font-semibold uppercase tracking-[0.18em] text-ui-grey">Visit & Contact</h3>
          <ul className="mt-4 space-y-4 text-white/80">
            <li className="flex gap-3"><MapPin className="mt-0.5 size-5 shrink-0 text-orange" /><a href={SITE.mapLink} target="_blank" rel="noopener noreferrer" className="hover:text-orange">{SITE.address}</a></li>
            <li className="flex gap-3"><Phone className="mt-0.5 size-5 shrink-0 text-orange" /><a href={telLink} className="hover:text-orange">{SITE.phoneDisplay}</a></li>
            <li className="flex gap-3"><Clock className="mt-0.5 size-5 shrink-0 text-orange" />{SITE.hours}</li>
            <li className="flex gap-3"><InstagramIcon className="mt-0.5 size-5 shrink-0 text-orange" /><a href={SITE.instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-orange">{SITE.instagramHandle}</a></li>
          </ul>
        </div>
      </div>
      <div className="relative border-t border-white/10">
        <div className="container-x flex flex-col gap-2 py-6 text-sm text-white/50 md:flex-row md:items-center md:justify-between">
          <p>© 2026 shawarma.in. All rights reserved.</p>
          <p>Freshly carved in Changaramkulam, Kerala.</p>
        </div>
      </div>
      {/* room for the sticky mobile order bar */}
      <div className="h-24 md:hidden" aria-hidden />
    </footer>
  );
}
