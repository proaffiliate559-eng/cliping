export type CategoryId = "shawarma" | "fries" | "sides" | "drinks";
export type Tag = "Bestseller" | "Spicy" | "New" | "Veg";

export type Art =
  | { kind: "wrap"; variant: "classic" | "spicy" | "bbq" }
  | { kind: "fries"; variant: "truffle" | "double" | "sunrise" | "loaded" | "sweet" }
  | { kind: "rings" }
  | { kind: "nuggets" }
  | { kind: "drink"; variant: "chocolate" | "strawberry" | "orange" | "mojito" | "lemonade" };

export type MenuItem = {
  id: string;
  name: string;
  description: string;
  price: number;
  category: CategoryId | "combo";
  tags?: Tag[];
  art: Art;
  /** Drop a real photo in /public/images and set its path here to replace the illustration. */
  image?: string;
};

export const CATEGORIES: { id: CategoryId; label: string; blurb: string }[] = [
  { id: "shawarma", label: "Shawarma", blurb: "Freshly carved, rolled to order." },
  { id: "fries", label: "Fries Box", blurb: "Big boxes, bold toppings." },
  { id: "sides", label: "Sides & Extras", blurb: "Because one bite is never enough." },
  { id: "drinks", label: "Drinks", blurb: "Shakes, juices and coolers." },
];

export const MENU: MenuItem[] = [
  // SHAWARMA
  { id: "classic", image: "/figma/menu-chicken-classic.jpg", name: "The Classic Shawarma", price: 89, category: "shawarma", tags: ["Bestseller"],
    description: "Juicy chicken, melted cheese, crisp lettuce, tomato, onions, and signature sauce.",
    art: { kind: "wrap", variant: "classic" } },
  { id: "spicy", image: "/figma/menu-peri-peri.jpg", name: "Spicy Special Shawarma", price: 109, category: "shawarma", tags: ["Spicy"],
    description: "Spicy chicken, jalapeños, slaw, spicy mayo.",
    art: { kind: "wrap", variant: "spicy" } },
  { id: "bbq", image: "/images/wrap-bbq.jpg", name: "BBQ Shawarma", price: 119, category: "shawarma", tags: ["New"],
    description: "Smoked chicken, onion rings, BBQ sauce, pickles, cheddar.",
    art: { kind: "wrap", variant: "bbq" } },
  // FRIES BOX
  { id: "truffle-royale", name: "Truffle Royale", price: 139, category: "fries", tags: ["Bestseller"],
    description: "Premium fries with truffle aioli, Swiss cheese, caramelized onions.",
    art: { kind: "fries", variant: "truffle" } },
  { id: "double-trouble", name: "Double Trouble", price: 129, category: "fries",
    description: "Double fries, double cheddar, crispy sliced beef, smoky sauce.",
    art: { kind: "fries", variant: "double" } },
  { id: "sunrise-box", name: "Sunrise Box", price: 119, category: "fries", tags: ["New"],
    description: "Beef fries, fried egg, hash brown, cheddar, spicy mayo.",
    art: { kind: "fries", variant: "sunrise" } },
  // SIDES & EXTRAS
  { id: "loaded-fries", image: "/figma/menu-loaded-fries.jpg", tags: ["New"], name: "Loaded Fries", price: 119, category: "sides",
    description: "Cheese sauce, bacon bits, spring onion.",
    art: { kind: "fries", variant: "loaded" } },
  { id: "sweet-potato-fries", name: "Sweet Potato Fries", price: 79, category: "sides", tags: ["Veg"],
    description: "Lightly spiced and extra crispy.",
    art: { kind: "fries", variant: "sweet" } },
  { id: "onion-rings", name: "Onion Rings", price: 49, category: "sides", tags: ["Veg"],
    description: "Crispy battered rings with dip.",
    art: { kind: "rings" } },
  { id: "nuggets", name: "Chicken Nuggets", price: 59, category: "sides",
    description: "Juicy bites with your choice of dipping sauce.",
    art: { kind: "nuggets" } },
  // DRINKS (placeholder prices: confirm before launch)
  { id: "chocolate-shake", image: "/images/drink-chocolate.jpg", name: "Chocolate Shake", price: 99, category: "drinks", tags: ["Bestseller"],
    description: "Thick, creamy and loaded with real chocolate.",
    art: { kind: "drink", variant: "chocolate" } },
  { id: "strawberry-shake", image: "/images/drink-strawberry.jpg", name: "Strawberry Shake", price: 99, category: "drinks",
    description: "Sweet strawberries blended smooth with ice cream.",
    art: { kind: "drink", variant: "strawberry" } },
  { id: "orange-juice", image: "/images/drink-orange.jpg", name: "Fresh Orange Juice", price: 79, category: "drinks", tags: ["Veg"],
    description: "Squeezed fresh, served chilled.",
    art: { kind: "drink", variant: "orange" } },
  { id: "mint-mojito", image: "/images/drink-mojito.jpg", name: "Mint Mojito", price: 69, category: "drinks",
    description: "Fresh mint, lime and soda over crushed ice.",
    art: { kind: "drink", variant: "mojito" } },
  { id: "lemonade", image: "/images/drink-lemonade.jpg", name: "Classic Lemonade", price: 49, category: "drinks",
    description: "Zesty, cool and just sweet enough.",
    art: { kind: "drink", variant: "lemonade" } },
];

/** Combo shown in the offers banner. Price is a placeholder: set the real deal here. */
export const COMBO_PARTS = ["classic", "classic", "loaded-fries", "mint-mojito"];
export const COMBO: MenuItem = {
  id: "combo",
  name: "Combo Deal",
  price: 349,
  category: "combo",
  description: "2 Classic Shawarma + Loaded Fries + Mint Mojito.",
  art: { kind: "wrap", variant: "classic" },
  image: "/figma/offer.jpg",
};
/** Short headline for the combo banner. */
export const COMBO_HEADLINE = "2 Rolls + Fries + Drink";

export const ALL_ITEMS = [...MENU, COMBO];
export const findItem = (id: string) => ALL_ITEMS.find((i) => i.id === id);
export const isVeg = (i: MenuItem) => i.category === "drinks" || !!i.tags?.includes("Veg");
export const comboRegular = COMBO_PARTS.reduce((s, id) => s + (findItem(id)?.price ?? 0), 0);

/** Home page bestseller cards: display names from the brief, linked to menu items. */
export const BESTSELLERS = [
  { id: "classic", title: "Classic Chicken", blurb: "Our signature. Juicy chicken, garlic sauce, crisp veggies." },
  { id: "spicy", title: "Spicy Shawarma", blurb: "Spicy chicken, jalapeños and fiery mayo. Brave ones only." },
  { id: "bbq", title: "Loaded Wrap", blurb: "Smoked chicken, onion rings, BBQ sauce and cheddar. Fully loaded." },
];
