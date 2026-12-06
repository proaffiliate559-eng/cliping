import { z } from "zod";

/* Shared validation for CMS content. The admin saves only data that passes these schemas,
   and the public site falls back to defaults if a stored document ever fails them. */

const text = (max = 200) => z.string().trim().max(max);
const required = (max = 200) => text(max).min(1, "Required");

const LINK_RE = /^(https?:\/\/[^\s<>"']+|tel:\+?[\d\s-]+|mailto:[^\s<>"']+|\/[^\s<>"']*|#[\w-]*)$/i;
/** External/internal link: https://, tel:, mailto:, /path or #. Empty allowed. */
export const link = z.string().trim().max(500).refine((v) => v === "" || LINK_RE.test(v), "Use a full https:// link, tel:, mailto: or /path");
/** Image: site path (/images/...) or https URL (Supabase Storage). Empty allowed. */
export const imageUrl = z.string().trim().max(500).refine((v) => v === "" || /^\/[\w\-./]+$/.test(v) || /^https:\/\/[^\s<>"']+$/.test(v), "Upload an image or use a /path");
const mapEmbed = z.string().trim().max(800).refine((v) => {
  try {
    const u = new URL(v);
    return u.protocol === "https:" && /(^|\.)google\.[a-z.]+$/.test(u.hostname);
  } catch { return false; }
}, "Must be a Google Maps https:// embed link");

const slug = z.string().trim().regex(/^[a-z0-9][a-z0-9-]{0,39}$/, "Lowercase letters, numbers and dashes only");
const price = z.coerce.number().int("Whole rupees only").min(0).max(100000);

export const TAGS = ["Bestseller", "Spicy", "New", "Veg"] as const;
export const FEATURE_ICONS = ["leaf", "flame", "bike", "clock", "star", "heart"] as const;

export const settingsSchema = z.object({
  name: required(60),
  tagline: text(80),
  brandLine: text(80),
  description: text(300),
  phoneDisplay: required(40),
  phone: z.string().trim().regex(/^\+?\d{8,15}$/, "Digits only, with country code, e.g. +919999663322"),
  whatsapp: z.string().trim().regex(/^\d{8,15}$/, "Digits only with country code, no +, e.g. 919999663322"),
  email: z.union([z.literal(""), z.string().trim().email().max(120)]),
  instagramHandle: text(60),
  instagramUrl: link,
  facebookUrl: link,
  youtubeUrl: link,
  outletName: text(80),
  address: required(200),
  area: text(80),
  hours: required(60),
  mapEmbed,
  mapLink: link,
  swiggyUrl: link,
  zomatoUrl: link,
  appStoreUrl: link,
  playStoreUrl: link,
  logo: imageUrl,
  logoWhite: imageUrl,
});

const feature = z.object({ icon: z.enum(FEATURE_ICONS), title: required(60), text: text(200), short: text(80) });
const review = z.object({ name: required(60), source: text(60), text: required(400) });

export const homeSchema = z.object({
  heroChip: text(80),
  heroChipShort: text(40),
  heroTitle1: required(40),
  heroTitle2: text(40),
  heroText: text(300),
  heroTextShort: text(160),
  heroImage: imageUrl,
  heroImageMobile: imageUrl,
  heroImageAlt: text(160),
  menuEyebrow: text(40),
  menuTitle: required(80),
  menuIntro: text(200),
  featured: z.array(slug).max(4),
  whyTitle: required(80),
  whyIntro: text(200),
  features: z.array(feature).min(1).max(6),
  appTitle: text(80),
  appTitleShort: text(60),
  appText: text(200),
  appTextShort: text(120),
  appEnabled: z.boolean(),
  reviewsTitle: text(80),
  reviews: z.array(review).max(9),
  visitTitle: text(60),
});

export const offersSchema = z.object({
  promoEnabled: z.boolean(),
  promoText: text(120),
  promoTextShort: text(60),
  promoCode: text(30),
  comboEnabled: z.boolean(),
  comboName: required(60),
  comboHeadline: required(60),
  comboDescription: text(200),
  comboNote: text(120),
  comboPrice: price,
  comboParts: z.array(slug).min(1).max(8),
  comboImage: imageUrl,
});

const art = z.object({ kind: z.enum(["wrap", "fries", "rings", "nuggets", "drink"]), variant: z.string().max(20).optional() });

export const menuItemSchema = z.object({
  id: slug,
  name: required(80),
  description: text(300),
  price,
  category: slug,
  tags: z.array(z.enum(TAGS)).max(4).default([]),
  image: imageUrl.optional(),
  art: art.optional(),
  available: z.boolean().default(true),
});

export const categorySchema = z.object({ id: slug, label: required(40), blurb: text(120) });

export const menuSchema = z
  .object({ categories: z.array(categorySchema).min(1).max(20), items: z.array(menuItemSchema).max(200) })
  .superRefine((m, ctx) => {
    const cats = new Set<string>();
    m.categories.forEach((c, i) => {
      if (cats.has(c.id)) ctx.addIssue({ code: "custom", path: ["categories", i, "id"], message: `Duplicate category id "${c.id}"` });
      cats.add(c.id);
    });
    const ids = new Set<string>();
    m.items.forEach((it, i) => {
      if (it.id === "combo") ctx.addIssue({ code: "custom", path: ["items", i, "id"], message: `"combo" is reserved` });
      if (ids.has(it.id)) ctx.addIssue({ code: "custom", path: ["items", i, "id"], message: `Duplicate item id "${it.id}"` });
      ids.add(it.id);
      if (!cats.has(it.category)) ctx.addIssue({ code: "custom", path: ["items", i, "category"], message: "Unknown category" });
    });
  });

const galleryItem = z.object({ title: required(60), src: imageUrl });

export const gallerySchema = z.object({
  storyTitle: required(80),
  storyAccent: text(60),
  storyParagraphs: z.array(text(800)).min(1).max(6),
  storyImage: imageUrl,
  storyImageAlt: text(160),
  teamTitle: text(80),
  teamIntro: text(200),
  teamImage: imageUrl,
  teamImageAlt: text(160),
  items: z.array(galleryItem).max(12),
});

export const SCHEMAS = { settings: settingsSchema, home: homeSchema, offers: offersSchema, menu: menuSchema, gallery: gallerySchema };
export type ContentKey = keyof typeof SCHEMAS;
export const CONTENT_KEYS = Object.keys(SCHEMAS) as ContentKey[];

export type Settings = z.infer<typeof settingsSchema>;
export type HomeContent = z.infer<typeof homeSchema>;
export type Offers = z.infer<typeof offersSchema>;
export type MenuContent = z.infer<typeof menuSchema>;
export type GalleryContent = z.infer<typeof gallerySchema>;
export type SiteContent = { settings: Settings; home: HomeContent; offers: Offers; menu: MenuContent; gallery: GalleryContent };
