# Garments Store: WhatsApp order website

Plain HTML/CSS/JS. No server, no database. You can host it free on Netlify, Vercel or GitHub Pages.

## How it works
Customer picks a product → chooses size and quantity → Cart → fills in name, mobile and address → **Place Order on WhatsApp**.
The full order (items, size, qty, total, address) opens **on the client's WhatsApp number** as a ready-made message, and the customer just presses Send.

## Setting it up for a new client (edit only `config.js`)
- `name`, `tagline`: shop name (logo)
- `whatsapp`: client's number with country code, e.g. `919876543210`
- `phoneDisplay`, `storeAddress`, `mapLink`
- `freeDeliveryAbove`, `deliveryCharge`
- `heroSlides`: banner text and images
- `products`: name, category (`men`/`women`/`kids`), price, mrp, sizes, img
- `credit`: your name in the footer ("Website by JBR")

Images: the demo images are AI-generated (no copyright) and hosted on Vercel Blob. For a real client, put their own photos in an `images/` folder and set `img: "images/shirt1.jpg"`.

## Supabase (orders and products database)
- Every order is saved in the Supabase `orders` table (through the `place_order` function; the server recalculates prices), and also goes to WhatsApp.
- Products load from the `products` table. If Supabase is unreachable, the list in `config.js` is used.
- Admin panel: `/admin.html`. View orders, change status, edit and add products.
- Making an admin: Supabase Dashboard → Authentication → Users → **Add user** (email + password, Auto Confirm). Then in the SQL Editor:
  `insert into admins (email) values ('owner@example.com');`
- New client: create a new Supabase project, run the SQL from `supabase.sql`, and put the URL and anonKey in `config.js`.
- Delivery rules (999 / 60) are in both `config.js` and the `place_order` SQL function. Change them in both places.
