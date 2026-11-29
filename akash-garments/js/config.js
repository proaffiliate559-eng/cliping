// ─────────────────────────────────────────────────────────────
//  Akash Garments: shop settings. Edit this file to go live.
// ─────────────────────────────────────────────────────────────
export const CONFIG = {
  shop: {
    name: 'Akash Garments',
    tagline: 'Fashion for the whole family',
    // Shop owner's WhatsApp number with country code, digits only (orders go here)
    whatsapp: '919876543210',
    phone: '+91 98765 43210',
    instagram: 'akashgarments', // Instagram username without @
    address: 'Main Bazaar Road, Near Clock Tower',
    city: 'Your City',
    state: 'Your State',
    pincode: '000000',
    hours: 'Mon–Sun, 10:00 AM – 9:00 PM',
    // Text used for the Google Map embed (or "lat,lng")
    mapQuery: 'Main Bazaar Road, Near Clock Tower, Your City',
    upiId: 'akashgarments@upi', // shown when customer chooses UPI
  },

  delivery: {
    charge: 50,         // ₹ delivery charge
    freeAbove: 999,     // free delivery when subtotal ≥ this (0 = never free)
  },

  // Where products come from:
  //  'json'   → data/products.json (default)
  //  'sheet'  → a Google Sheet published as CSV (File → Share → Publish to web → CSV)
  //  'supabase' → see js/db/supabase.js
  products: {
    source: 'json',
    jsonUrl: 'data/products.json',
    sheetCsvUrl: '', // e.g. https://docs.google.com/spreadsheets/d/e/XXXX/pub?output=csv
  },

  // Where orders are saved: 'local' (browser localStorage) or 'supabase'
  orders: { store: 'local' },

  supabase: { url: '', anonKey: '' },

  // Automatic order confirmation to the customer's WhatsApp
  // via WhatsApp Business API (Interakt / AiSensy / WATI).
  // When enabled, the site POSTs the order to /api/notify-order (a Vercel serverless
  // function, see api/notify-order.js). API keys live in Vercel env vars, never here.
  customerNotify: { enabled: false, endpoint: 'api/notify-order' },

  // SHA-256 hash of the admin password. Default password: akash@123
  // Change it: open admin page → Settings → "Change password" and paste the new hash here.
  adminPasswordHash: '40632009779ae7369c4a50d5ea43fe7f5cc330252eb17e65d663b8a1b5df104c',

  categories: [
    { id: 'men', name: 'Men', hi: 'पुरुष' },
    { id: 'women', name: 'Women', hi: 'महिला' },
    { id: 'kids', name: 'Kids', hi: 'बच्चे' },
    { id: 'ethnic', name: 'Ethnic Wear', hi: 'एथनिक' },
    { id: 'winter', name: 'Winter Wear', hi: 'सर्दी' },
  ],

  allSizes: ['S', 'M', 'L', 'XL', 'XXL', 'Free Size'],

  // Colour name → swatch colour (add more as needed)
  colorHex: {
    White: '#f4f4f2', 'Sky Blue': '#7cb8e8', Black: '#2b2b2b', Navy: '#1f2f5c', Maroon: '#8B1E3F',
    Grey: '#8a8f98', Blue: '#2f5fae', Olive: '#6b7a3a', Pink: '#e98bb0', Yellow: '#e8c547',
    Green: '#2f7d4f', Peach: '#f2b38f', Beige: '#d9c6a5', Purple: '#7b4fa8', Red: '#c8283a',
    Brown: '#7a5233', Orange: '#e8833a', Cream: '#f3e9d2',
  },

  banners: [
    { title: 'Winter Sale', sub: 'Up to 50% OFF on hoodies & jackets', cta: 'Shop Winter', href: 'category.html?c=winter', bg: 'linear-gradient(120deg,#8B1E3F,#c2416b)' },
    { title: 'Wedding Season', sub: 'Kurtas, sarees & Nehru jackets', cta: 'Shop Ethnic', href: 'category.html?c=ethnic', bg: 'linear-gradient(120deg,#5b1a33,#a8543a)' },
    { title: 'Free Delivery', sub: 'On orders above ₹999 · Cash on Delivery', cta: 'Shop Now', href: 'category.html', bg: 'linear-gradient(120deg,#222,#5a4b52)' },
  ],
};
