import Link from "next/link";
import { MapPin, Phone } from "lucide-react";
import { LEGAL, telLink, waLink } from "@/lib/site";
import { getContent } from "@/lib/content/server";
import { InstagramIcon } from "./icons";

const EXPLORE = [
  { href: "/menu", label: "Menu" },
  { href: "/#offers", label: "Offers" },
  { href: "/contact#locations", label: "Locations" },
  { href: "/about", label: "About us" },
];
const LEGAL_SHORT = ["Privacy policy", "Terms of use", "Refund policy"];

function FLink({ href, label, external, className }: { href: string; label: string; external?: boolean; className: string }) {
  return external ? (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{label}</a>
  ) : (
    <Link href={href} className={className}>{label}</Link>
  );
}

export async function Footer() {
  const { settings: s } = await getContent();
  const HELP = [
    { href: waLink(s.whatsapp, `Hi ${s.name}! I'd like to track my order.`), label: "Track order", external: true },
    { href: "/order", label: "Order online" },
    { href: "/contact#contact-form", label: "Contact" },
    { href: waLink(s.whatsapp, `Hi ${s.name}! I'm interested in a franchise.`), label: "Franchise", external: true },
  ];
  const socials = [
    { href: s.instagramUrl, label: "Instagram", Icon: InstagramIcon, external: true },
    { href: telLink(s.phone), label: "Call us", Icon: Phone, external: false },
    { href: s.mapLink, label: "Directions", Icon: MapPin, external: true },
  ];
  const logo = s.logo || "/figma/logo-orange.svg";
  const cols = [
    { title: "Explore", links: EXPLORE },
    { title: "Help", links: HELP },
    { title: "Legal", links: LEGAL.map((l, i) => ({ ...l, label: LEGAL_SHORT[i] ?? l.label })) },
  ];
  const link = "text-[15px] text-ui-grey transition hover:text-orange";

  return (
    <footer className="bg-charcoal text-white">
      {/* Desktop / tablet (Figma desktop footer) */}
      <div className="container-x hidden pb-8 pt-[72px] md:block">
        <div className="flex gap-16">
          <div className="flex-1">
            <Link href="/" aria-label={`${s.name} home`} className="inline-block">
              <img src={logo} alt={s.name} width={150} height={107} className="h-[107px] w-auto" />
            </Link>
            <p className="mt-5 max-w-[280px] leading-normal text-ui-grey">Authentic shawarma, made fresh every day.</p>
            <div className="mt-5 flex gap-3">
              {socials.map(({ href, label, Icon, external }) => (
                <a key={label} href={href} aria-label={label} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="grid size-[38px] place-items-center rounded-full bg-white/[0.08] text-white transition hover:bg-orange">
                  <Icon className="size-[18px]" />
                </a>
              ))}
            </div>
          </div>
          {cols.map((c) => (
            <div key={c.title} className="w-[180px] max-lg:w-auto">
              <h3 className="font-bold">{c.title}</h3>
              <ul className="mt-3.5 space-y-3.5">
                {c.links.map((l) => (
                  <li key={l.label}><FLink {...l} className={link} /></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-12 h-px bg-white/[0.12]" />
        <div className="mt-12 flex justify-between text-sm">
          <p className="text-ui-grey">© {new Date().getFullYear()} {cap(s.name)} · All rights reserved</p>
          <p className="font-semibold text-orange">{s.brandLine}</p>
        </div>
      </div>

      {/* Mobile (Figma mobile footer); bottom padding leaves room for the bottom nav */}
      <div className="flex flex-col items-center gap-5 px-5 pb-[120px] pt-10 text-center md:hidden">
        <Link href="/" aria-label={`${s.name} home`}>
          <img src={logo} alt={s.name} width={120} height={86} className="h-[86px] w-auto" />
        </Link>
        <p className="text-sm font-medium text-ui-grey">{s.area} · {s.hours}</p>
        <nav className="flex flex-wrap justify-center gap-5 text-sm font-semibold" aria-label="Footer">
          <Link href="/menu">Menu</Link>
          <Link href="/#offers">Offers</Link>
          <Link href="/about">About</Link>
          <Link href="/contact#contact-form">Contact</Link>
        </nav>
        <nav className="flex flex-wrap justify-center gap-4 text-xs text-ui-grey" aria-label="Legal">
          {LEGAL.map((l, i) => <Link key={l.href} href={l.href}>{LEGAL_SHORT[i]}</Link>)}
        </nav>
        <p className="text-xs text-ui-grey">© {new Date().getFullYear()} {cap(s.name)}</p>
      </div>
    </footer>
  );
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
