import type { GalleryContent, HomeContent, MenuContent, Offers, Settings, SiteContent } from "./schema";

/* The website's built-in content. Used until something is published from /admin,
   and as a safe fallback if Supabase is not configured or unreachable. */

export const DEFAULT_SETTINGS: Settings = {
  name: "shawarma.in",
  tagline: "Authentic Shawarma",
  brandLine: "Good Food. Good Mood.",
  description:
    "Real shawarma, real flavour. Freshly carved, boldly seasoned shawarma, loaded fries and shakes from shawarma.in, Changaramkulam, Kerala.",
  phoneDisplay: "+91 9999 66 33 22",
  phone: "+919999663322",
  whatsapp: "919999663322",
  email: "",
  instagramHandle: "@shawarma.in",
  instagramUrl: "https://instagram.com/shawarma.in",
  facebookUrl: "#",
  youtubeUrl: "#",
  outletName: "shawarma.in Changaramkulam",
  address: "Changaramkulam, Malappuram, Kerala, India",
  area: "Changaramkulam",
  hours: "Always Open",
  mapEmbed: "https://www.google.com/maps?q=Changaramkulam,+Kerala&output=embed",
  mapLink: "https://maps.google.com/?q=Changaramkulam,+Kerala",
  swiggyUrl: "https://www.swiggy.com/",
  zomatoUrl: "https://www.zomato.com/",
  appStoreUrl: "#",
  playStoreUrl: "#",
  logo: "/figma/logo-orange.svg",
  logoWhite: "/figma/logo-white.svg",
};

export const DEFAULT_HOME: HomeContent = {
  heroChip: "Authentic Shawarma · Changaramkulam",
  heroChipShort: "Changaramkulam",
  heroTitle1: "Good Food.",
  heroTitle2: "Good Mood.",
  heroText:
    "Slow-roasted on the spit, wrapped fresh and loaded with our signature garlic toum. Order online and get it hot at your door in 30 minutes.",
  heroTextShort: "Slow-roasted, wrapped fresh and loaded with our signature garlic toum.",
  heroImage: "/figma/hero.webp",
  heroImageMobile: "/figma/hero-mobile.webp",
  heroImageAlt: "Classic chicken shawarma wrap, sliced open",
  menuEyebrow: "Our menu",
  menuTitle: "Crowd favourites, fresh off the spit",
  menuIntro: "Hand-picked bestsellers our regulars can't stop ordering.",
  featured: ["classic", "spicy", "bbq", "loaded-fries"],
  whyTitle: "Simple. Bold. Friendly.",
  whyIntro: "Everything we make starts with honest ingredients and ends with a smile.",
  features: [
    { icon: "leaf", title: "Fresh every day", text: "Marinated overnight and roasted fresh on the spit — never frozen.", short: "Marinated overnight, roasted fresh." },
    { icon: "flame", title: "Signature garlic toum", text: "Our house-made creamy garlic sauce that keeps you coming back.", short: "House-made, creamy, addictive." },
    { icon: "bike", title: "Hot & fast delivery", text: "Packed to stay hot and crisp, at your door in about 30 minutes.", short: "At your door in about 30 minutes." },
  ],
  appEnabled: true,
  appTitle: "Your favourite shawarma, one tap away.",
  appTitleShort: "Order faster on the app",
  appText: "Track orders live, save favourites and unlock app-only offers.",
  appTextShort: "Live tracking, saved favourites & app-only offers.",
  reviewsTitle: "Loved by shawarma lovers",
  // PLACEHOLDER reviews: replace with real customer reviews from /admin before launch.
  reviews: [
    { name: "Arjun M.", source: "Google review", text: "Hands down the juiciest shawarma around. The garlic sauce is unreal and it's always fresh off the spit." },
    { name: "Fathima R.", source: "Google review", text: "Ordered at midnight and it arrived hot. The Spicy Special has real kick. Our family's new favourite." },
    { name: "Nikhil P.", source: "Zomato review", text: "Loaded fries plus a Classic is my go-to combo. Generous portions, friendly staff, great prices." },
  ],
  visitTitle: "Come hungry, leave happy.",
};

export const DEFAULT_OFFERS: Offers = {
  promoEnabled: true,
  promoText: "Flat 20% off on your first order — use code",
  promoTextShort: "20% off first order ·",
  promoCode: "SHAWARMA20",
  comboEnabled: true,
  comboName: "Combo Deal",
  comboHeadline: "2 Rolls + Fries + Drink",
  comboDescription: "2 Classic Shawarma + Loaded Fries + Mint Mojito.",
  comboNote: "Perfect for sharing. Available all day, every day.",
  comboPrice: 349,
  comboParts: ["classic", "classic", "loaded-fries", "mint-mojito"],
  comboImage: "/figma/offer.jpg",
};

export const DEFAULT_MENU: MenuContent = {
  categories: [
    { id: "shawarma", label: "Shawarma", blurb: "Freshly carved, rolled to order." },
    { id: "fries", label: "Fries Box", blurb: "Big boxes, bold toppings." },
    { id: "sides", label: "Sides & Extras", blurb: "Because one bite is never enough." },
    { id: "drinks", label: "Drinks", blurb: "Shakes, juices and coolers." },
  ],
  items: [
    { id: "classic", image: "/figma/menu-chicken-classic.jpg", name: "The Classic Shawarma", price: 89, category: "shawarma", tags: ["Bestseller"], available: true,
      description: "Juicy chicken, melted cheese, crisp lettuce, tomato, onions, and signature sauce.", art: { kind: "wrap", variant: "classic" } },
    { id: "spicy", image: "/figma/menu-peri-peri.jpg", name: "Spicy Special Shawarma", price: 109, category: "shawarma", tags: ["Spicy"], available: true,
      description: "Spicy chicken, jalapeños, slaw, spicy mayo.", art: { kind: "wrap", variant: "spicy" } },
    { id: "bbq", image: "/images/wrap-bbq.jpg", name: "BBQ Shawarma", price: 119, category: "shawarma", tags: ["New"], available: true,
      description: "Smoked chicken, onion rings, BBQ sauce, pickles, cheddar.", art: { kind: "wrap", variant: "bbq" } },
    { id: "truffle-royale", name: "Truffle Royale", price: 139, category: "fries", tags: ["Bestseller"], available: true,
      description: "Premium fries with truffle aioli, Swiss cheese, caramelized onions.", art: { kind: "fries", variant: "truffle" } },
    { id: "double-trouble", name: "Double Trouble", price: 129, category: "fries", tags: [], available: true,
      description: "Double fries, double cheddar, crispy sliced beef, smoky sauce.", art: { kind: "fries", variant: "double" } },
    { id: "sunrise-box", name: "Sunrise Box", price: 119, category: "fries", tags: ["New"], available: true,
      description: "Beef fries, fried egg, hash brown, cheddar, spicy mayo.", art: { kind: "fries", variant: "sunrise" } },
    { id: "loaded-fries", image: "/figma/menu-loaded-fries.jpg", name: "Loaded Fries", price: 119, category: "sides", tags: ["New"], available: true,
      description: "Cheese sauce, bacon bits, spring onion.", art: { kind: "fries", variant: "loaded" } },
    { id: "sweet-potato-fries", name: "Sweet Potato Fries", price: 79, category: "sides", tags: ["Veg"], available: true,
      description: "Lightly spiced and extra crispy.", art: { kind: "fries", variant: "sweet" } },
    { id: "onion-rings", name: "Onion Rings", price: 49, category: "sides", tags: ["Veg"], available: true,
      description: "Crispy battered rings with dip.", art: { kind: "rings" } },
    { id: "nuggets", name: "Chicken Nuggets", price: 59, category: "sides", tags: [], available: true,
      description: "Juicy bites with your choice of dipping sauce.", art: { kind: "nuggets" } },
    // Drinks: placeholder prices, confirm before launch.
    { id: "chocolate-shake", image: "/images/drink-chocolate.jpg", name: "Chocolate Shake", price: 99, category: "drinks", tags: ["Bestseller"], available: true,
      description: "Thick, creamy and loaded with real chocolate.", art: { kind: "drink", variant: "chocolate" } },
    { id: "strawberry-shake", image: "/images/drink-strawberry.jpg", name: "Strawberry Shake", price: 99, category: "drinks", tags: [], available: true,
      description: "Sweet strawberries blended smooth with ice cream.", art: { kind: "drink", variant: "strawberry" } },
    { id: "orange-juice", image: "/images/drink-orange.jpg", name: "Fresh Orange Juice", price: 79, category: "drinks", tags: ["Veg"], available: true,
      description: "Squeezed fresh, served chilled.", art: { kind: "drink", variant: "orange" } },
    { id: "mint-mojito", image: "/images/drink-mojito.jpg", name: "Mint Mojito", price: 69, category: "drinks", tags: [], available: true,
      description: "Fresh mint, lime and soda over crushed ice.", art: { kind: "drink", variant: "mojito" } },
    { id: "lemonade", image: "/images/drink-lemonade.jpg", name: "Classic Lemonade", price: 49, category: "drinks", tags: [], available: true,
      description: "Zesty, cool and just sweet enough.", art: { kind: "drink", variant: "lemonade" } },
  ],
};

export const DEFAULT_GALLERY: GalleryContent = {
  storyTitle: "A passion for the perfect wrap,",
  storyAccent: "rooted in Kerala.",
  storyParagraphs: [
    "shawarma.in started with a craving we couldn't shake: shawarma the way it's meant to be. Juicy, slow-roasted chicken, carved fresh off the spit, wrapped warm with crisp veggies and a garlic sauce that people drive across town for.",
    "We're a Changaramkulam brand at heart. Kerala's love for bold spice and good company shapes everything we do, from our fiery Spicy Special to the late-night conversations at our counter.",
    "Every ingredient is prepped fresh every day. No shortcuts, no reheating, no compromises. Just good food and good mood.",
  ],
  storyImage: "/images/delivery.jpg",
  storyImageAlt: "shawarma.in outlet with a branded delivery scooter",
  teamTitle: "The people behind every wrap",
  teamIntro: "Our team in their beige-and-orange best, carving, rolling and smiling all day long.",
  teamImage: "/images/team.jpg",
  teamImageAlt: "The shawarma.in team in beige polos with orange collars and orange caps",
  items: [
    { title: "Our storefront", src: "/images/storefront.jpg" },
    { title: "Inside the outlet", src: "/images/friends.jpg" },
    { title: "Packed with care", src: "/images/packaging.jpg" },
  ],
};

export const DEFAULT_CONTENT: SiteContent = {
  settings: DEFAULT_SETTINGS,
  home: DEFAULT_HOME,
  offers: DEFAULT_OFFERS,
  menu: DEFAULT_MENU,
  gallery: DEFAULT_GALLERY,
};
