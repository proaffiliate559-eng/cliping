/** Deep equality that ignores object key order (jsonb does not keep it). */
export function sameJson(a: unknown, b: unknown): boolean {
  return stable(a) === stable(b);
}
function stable(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(stable).join(",")}]`;
  if (v && typeof v === "object") {
    return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${stable((v as Record<string, unknown>)[k])}`).join(",")}}`;
  }
  return JSON.stringify(v ?? null);
}

export const MEDIA_FOLDERS = ["banners", "menu", "gallery", "branding", "misc"] as const;
export type MediaFolder = (typeof MEDIA_FOLDERS)[number];

export const SECTION_LABELS = {
  settings: "Brand & contact",
  home: "Homepage",
  offers: "Offers & promo",
  menu: "Menu & prices",
  gallery: "About & gallery",
} as const;

export const slugify = (t: string) =>
  t.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 40);
