# shawarma.in website

Responsive, mobile-first restaurant site for **shawarma.in**, Changaramkulam, Kerala.
Next.js 15 (App Router) + Tailwind CSS 4 + Lucide icons. Font: Plus Jakarta Sans.

```bash
cd shawarma-in
npm install
npm run dev   # http://localhost:3000
```

On Vercel: import the repo and set **Root Directory** to `shawarma-in`.

### Hostinger (shared / hPanel hosting)
The whole site is static, so it runs on any Hostinger web hosting plan without Node.js.

```bash
npm run export          # builds plain HTML/CSS/JS into out/
```

1. hPanel → Websites → Manage → **File Manager** → open `public_html` (delete the default `default.php`/`index.php`).
2. Upload the **contents** of `out/` (zip them, upload, then Extract). `index.html` must sit directly in `public_html`, together with the hidden `.htaccess`.
3. hPanel → **Domains**: point your domain to this site; hPanel → **SSL**: install the free SSL.

### Hostinger VPS / Node.js hosting
`npm install && npm run build && npm start` (port 3000), behind Nginx or the plan's Node.js app setup.

## Pages
`/` Home · `/menu` Menu (sticky tabs, cart) · `/order` Checkout · `/about` · `/contact` (Locations & Contact) · `/privacy` · `/terms` · `/refund`

## Replace before launch
| What | Where |
|---|---|
| Fries box & sides photos | add files to `public/images/` and set `image: "/images/…"` in `lib/menu.ts` (illustrations show until then) |
| Drink prices, combo price | `lib/menu.ts` |
| Swiggy / Zomato / App Store / Play Store / Facebook / YouTube links | `lib/site.ts` |
| Customer reviews (placeholders) | `REVIEWS` in `app/page.tsx` |
| Legal text (placeholders) | `app/privacy`, `app/terms`, `app/refund` |

## Logo & photos (from the brand book)
Logo files in `public/` are vector traces of the brand-book logo: `logo.svg` (stacked, orange),
`logo-white.svg`, `logo-charcoal.svg`, `logo-horizontal(-white).svg`, `logo-icon(-white).svg`; favicon `app/icon.svg`.
UI follows the Figma file "Shawarma.in — Website UI" (desktop 1440 + mobile 390). Figma assets
(logo, hero, menu and combo photos, veg marks) are in `public/figma/`. Promo bar text and code live in
`lib/site.ts` (`promoCode: ""` hides it); the combo deal is `COMBO` in `lib/menu.ts`.

Photos in `public/images/` are cropped from the brand book (web resolution). Swap in original high-res
files with the same names when available.

## How ordering works
The cart is stored in the browser. "Place order" and the contact form open WhatsApp
(+91 9999 66 33 22) with the order or message pre-filled; there is no backend or payment yet.

## Brand
Colours are CSS variables in `app/globals.css` (`--orange`, `--ivory`, `--beige`, …) and Tailwind
utilities (`bg-orange`, `text-charcoal`, …). Headline classes: `.h1`, `.h2`, `.eyebrow`.
