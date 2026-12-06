import type { MenuContent, Offers } from "./content/schema";

export type Tag = "Bestseller" | "Spicy" | "New" | "Veg";

export type Art =
  | { kind: "wrap"; variant: "classic" | "spicy" | "bbq" }
  | { kind: "fries"; variant: "truffle" | "double" | "sunrise" | "loaded" | "sweet" }
  | { kind: "rings" }
  | { kind: "nuggets" }
  | { kind: "drink"; variant: "chocolate" | "strawberry" | "orange" | "mojito" | "lemonade" };

export type Category = { id: string; label: string; blurb: string };

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  /** Category id, or "combo" for the offer bundle. */
  category: string;
  tags?: Tag[];
  /** Built-in illustration shown when there is no photo. */
  art?: Art;
  /** Photo URL: /images/... or an uploaded Supabase Storage URL. */
  image?: string;
  available?: boolean;
};

export const COMBO_ID = "combo";

export const isVeg = (i: MenuItem) => i.category === "drinks" || !!i.tags?.includes("Veg");

/** Items visitors can see and order. */
export const visibleItems = (menu: MenuContent): MenuItem[] =>
  (menu.items as MenuItem[]).filter((i) => i.available !== false);

/** The combo offer as an orderable cart item (null when switched off). */
export function comboItem(offers: Offers): MenuItem | null {
  if (!offers.comboEnabled) return null;
  return {
    id: COMBO_ID,
    name: offers.comboName,
    description: offers.comboDescription,
    price: offers.comboPrice,
    category: COMBO_ID,
    image: offers.comboImage || undefined,
    art: { kind: "wrap", variant: "classic" },
  };
}

/** Price of the combo parts bought separately (for the strike-through). */
export const comboRegular = (offers: Offers, menu: MenuContent) =>
  offers.comboParts.reduce((s, id) => s + (menu.items.find((i) => i.id === id)?.price ?? 0), 0);
