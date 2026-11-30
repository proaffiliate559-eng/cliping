/* =====================================================
   SHOP CONFIG — har naye client ke liye sirf ye file badlo
   ===================================================== */
const IMG = "https://rwpbra4i3kv7sfem.public.blob.vercel-storage.com/garments/hd/"; // AI-generated, copyright-free images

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
  // Supabase: products yahin se aate hain aur har order yahan save hota hai.
  // anonKey public key hai (browser me dikhna normal hai); data RLS rules se safe hai.
  supabase: {
    url: "https://scdlfarbnucbjvhgszxf.supabase.co",
    anonKey: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNjZGxmYXJibnVjYmp2aGdzenhmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU5Nzc4ODksImV4cCI6MjExMTU1Mzg4OX0.tSmsNazuaqXbGyxkeBIDQdRiM25P1s4_DeNGRIL_GZ4"
  },
  credit: { text: "Website by JBR", link: "#" }, // aapka (developer) naam footer me

  categoryImages: { men: IMG + "c1.webp", women: IMG + "c2.webp", kids: IMG + "c3.webp" },

  heroSlides: [
    { kicker: "Welcome to Akash Garments", title: "Style for", highlight: "Everyone",
      text: "Discover the latest fashion collection for Men, Women & Kids.",
      img: IMG + "h1.webp", bg: "#efe7dd" },
    { kicker: "New Arrivals", title: "Festive", highlight: "Collection",
      text: "Kurtis, suits aur ethnic wear — naye designs har hafte.",
      img: IMG + "h2.webp", bg: "#f6e3e8" },
    { kicker: "Kids Special", title: "Little", highlight: "Fashion",
      text: "Comfortable cotton wear for your little ones.",
      img: IMG + "h3.webp", bg: "#e2f2e6" }
  ],

  /* Backup list: Supabase band ho to ye dikhenge. Asli products Supabase ki "products" table me edit karo. */
  /* category: men | women | kids */
  products: [
    { id: 1, name: "Men's Casual Shirt", category: "men", price: 799, mrp: 1299, sizes: ["S","M","L","XL","XXL"],
      img: IMG + "p1.webp" },
    { id: 2, name: "Women's Kurti", category: "women", price: 899, mrp: 1499, sizes: ["S","M","L","XL"],
      img: IMG + "p2.webp" },
    { id: 3, name: "Kids Printed T-Shirt", category: "kids", price: 499, mrp: 799, sizes: ["2-3Y","4-5Y","6-7Y","8-9Y"],
      img: IMG + "p3.webp" },
    { id: 4, name: "Men's Denim Jeans", category: "men", price: 1299, mrp: 1999, sizes: ["28","30","32","34","36"],
      img: IMG + "p4.webp" },
    { id: 5, name: "Men's Polo T-Shirt", category: "men", price: 599, mrp: 999, sizes: ["S","M","L","XL"],
      img: IMG + "p5.webp" },
    { id: 6, name: "Women's Anarkali Suit", category: "women", price: 1499, mrp: 2499, sizes: ["S","M","L","XL"],
      img: IMG + "p6.webp" },
    { id: 7, name: "Kids Hoodie", category: "kids", price: 699, mrp: 1199, sizes: ["4-5Y","6-7Y","8-9Y","10-11Y"],
      img: IMG + "p7.webp" },
    { id: 8, name: "Women's Palazzo Set", category: "women", price: 999, mrp: 1699, sizes: ["S","M","L","XL"],
      img: IMG + "p8.webp" }
  ]
};
