/* =====================================================
   SHOP CONFIG — har naye client ke liye sirf ye file badlo
   ===================================================== */
window.SHOP = {
  name: "Akash",                    // logo line 1
  tagline: "Garments",              // logo line 2
  whatsapp: "919876543210",         // client ka WhatsApp number: country code ke saath, bina + aur space ke
  phoneDisplay: "+91 98765 43210",
  storeAddress: "Main Market, Your City",
  mapLink: "https://maps.google.com/?q=Main+Market",
  freeDeliveryAbove: 999,
  deliveryCharge: 60,
  instagram: "",                    // optional
  credit: { text: "Website by JBR", link: "#" }, // aapka (developer) naam footer me

  heroSlides: [
    { kicker: "Welcome to Akash Garments", title: "Style for", highlight: "Everyone",
      text: "Discover the latest fashion collection for Men, Women & Kids.",
      img: "https://images.unsplash.com/photo-1529139574466-a303027c1d8b?w=1200&q=80", bg: "#efe7dd" },
    { kicker: "New Arrivals", title: "Festive", highlight: "Collection",
      text: "Kurtis, suits aur ethnic wear — naye designs har hafte.",
      img: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=1200&q=80", bg: "#f6e3e8" },
    { kicker: "Kids Special", title: "Little", highlight: "Fashion",
      text: "Comfortable cotton wear for your little ones.",
      img: "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=1200&q=80", bg: "#e2f2e6" }
  ],

  /* category: men | women | kids */
  products: [
    { id: 1, name: "Men's Casual Shirt", category: "men", price: 799, mrp: 1299, sizes: ["S","M","L","XL","XXL"],
      img: "https://images.unsplash.com/photo-1596755094514-f87e34085b2c?w=600&q=80" },
    { id: 2, name: "Women's Kurti", category: "women", price: 899, mrp: 1499, sizes: ["S","M","L","XL"],
      img: "https://images.unsplash.com/photo-1583391733956-6c78276477e2?w=600&q=80" },
    { id: 3, name: "Kids Printed T-Shirt", category: "kids", price: 499, mrp: 799, sizes: ["2-3Y","4-5Y","6-7Y","8-9Y"],
      img: "https://images.unsplash.com/photo-1519238263530-99bdd11df2ea?w=600&q=80" },
    { id: 4, name: "Men's Denim Jeans", category: "men", price: 1299, mrp: 1999, sizes: ["28","30","32","34","36"],
      img: "https://images.unsplash.com/photo-1542272604-787c3835535d?w=600&q=80" },
    { id: 5, name: "Men's Polo T-Shirt", category: "men", price: 599, mrp: 999, sizes: ["S","M","L","XL"],
      img: "https://images.unsplash.com/photo-1586363104862-3a5e2ab60d99?w=600&q=80" },
    { id: 6, name: "Women's Anarkali Suit", category: "women", price: 1499, mrp: 2499, sizes: ["S","M","L","XL"],
      img: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?w=600&q=80" },
    { id: 7, name: "Kids Hoodie", category: "kids", price: 699, mrp: 1199, sizes: ["4-5Y","6-7Y","8-9Y","10-11Y"],
      img: "https://images.unsplash.com/photo-1503919545889-aef636e10ad4?w=600&q=80" },
    { id: 8, name: "Women's Palazzo Set", category: "women", price: 999, mrp: 1699, sizes: ["S","M","L","XL"],
      img: "https://images.unsplash.com/photo-1594633312681-425c7b97ccd1?w=600&q=80" }
  ]
};
