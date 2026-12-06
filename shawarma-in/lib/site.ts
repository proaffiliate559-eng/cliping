// Static navigation and small helpers. Business details (phone, address, links...) now come
// from the CMS: see lib/content/defaults.ts and /admin/settings.

export const waLink = (whatsapp: string, text?: string) =>
  `https://wa.me/${whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export const telLink = (phone: string) => `tel:${phone}`;

export const NAV = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Menu" },
  { href: "/#offers", label: "Offers" },
  { href: "/contact#locations", label: "Locations" },
  { href: "/about", label: "About" },
  { href: "/contact#contact-form", label: "Contact" },
];

export const LEGAL = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms & Conditions" },
  { href: "/refund", label: "Refund Policy" },
];

export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
