// Central business details. Edit here and every page updates.
export const SITE = {
  name: "shawarma.in",
  tagline: "Authentic Shawarma",
  brandLine: "Good Food. Good Mood.",
  description:
    "Real shawarma, real flavour. Freshly carved, boldly seasoned shawarma, loaded fries and shakes from shawarma.in, Changaramkulam, Kerala.",
  phoneDisplay: "+91 9999 66 33 22",
  phone: "+919999663322",
  whatsapp: "919999663322",
  instagramHandle: "@shawarma.in",
  instagramUrl: "https://instagram.com/shawarma.in",
  facebookUrl: "#", // TODO: add Facebook page URL
  youtubeUrl: "#", // TODO: add YouTube channel URL
  outletName: "shawarma.in Changaramkulam",
  address: "Changaramkulam, Malappuram, Kerala, India",
  hours: "Always Open",
  mapEmbed: "https://www.google.com/maps?q=Changaramkulam,+Kerala&output=embed",
  mapLink: "https://maps.google.com/?q=Changaramkulam,+Kerala",
  // TODO: replace with the outlet's own Swiggy / Zomato / app store listing URLs.
  swiggyUrl: "https://www.swiggy.com/",
  zomatoUrl: "https://www.zomato.com/",
  appStoreUrl: "#",
  playStoreUrl: "#",
  // Promo bar (top of every page). Set promoCode to "" to hide the bar.
  promoText: "Flat 20% off on your first order — use code",
  promoTextShort: "20% off first order ·",
  promoCode: "SHAWARMA20",
};

export const waLink = (text?: string) =>
  `https://wa.me/${SITE.whatsapp}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

export const telLink = `tel:${SITE.phone}`;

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
