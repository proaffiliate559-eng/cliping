# shawarma.in website

Responsive, mobile-first restaurant site for **shawarma.in**, Changaramkulam, Kerala.
Next.js 15 (App Router) + Tailwind CSS 4 + Lucide icons. Font: Plus Jakarta Sans.

```bash
cd shawarma-in
npm install
npm run dev   # http://localhost:3000
```

On Vercel: import the repo and set **Root Directory** to `shawarma-in`.

## Pages
`/` Home · `/menu` Menu (sticky tabs, cart) · `/order` Checkout · `/about` · `/contact` (Locations & Contact) · `/privacy` · `/terms` · `/refund`

## Replace before launch
| What | Where |
|---|---|
| Logo | `public/logo.svg`, `public/logo-icon.svg` (current files are placeholders), plus `app/icon.svg` favicon |
| Food photos | add files to `public/images/` and set `image: "/images/…"` on items in `lib/menu.ts` (illustrations show until then) |
| Hero photo | `Hero` in `app/page.tsx` (warm gradient backdrop now) |
| Team photo / outlet gallery | `app/about/page.tsx` |
| Drink prices, combo price | `lib/menu.ts` |
| Swiggy / Zomato / App Store / Play Store / Facebook / YouTube links | `lib/site.ts` |
| Customer reviews (placeholders) | `REVIEWS` in `app/page.tsx` |
| Legal text (placeholders) | `app/privacy`, `app/terms`, `app/refund` |

## How ordering works
The cart is stored in the browser. "Place order" and the contact form open WhatsApp
(+91 9999 66 33 22) with the order or message pre-filled; there is no backend or payment yet.

## Brand
Colours are CSS variables in `app/globals.css` (`--orange`, `--ivory`, `--beige`, …) and Tailwind
utilities (`bg-orange`, `text-charcoal`, …). Headline classes: `.h1`, `.h2`, `.eyebrow`.
