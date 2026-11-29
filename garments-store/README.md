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
