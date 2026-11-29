# Akash Garments: mobile-first clothing store with WhatsApp ordering

Fast, lightweight shop website for Instagram customers on budget Android phones.
Plain HTML + Tailwind CSS + vanilla JavaScript: **no framework, no build step needed to deploy.**
Home page is about 65 KB in total (CSS 7 KB, JS 12 KB gzipped) plus product photos, which load lazily.

## Pages

| File | What it does |
|---|---|
| `index.html` | Logo, offer slider, category tiles, New Arrivals, Best Sellers, Instagram section, footer |
| `category.html?c=men` | 2-column grid, search, category chips, filter (size, price, in stock), sort (newest, price, discount) |
| `product.html?id=…` | Swipeable gallery, price/MRP/discount %, size + colour selector, qty, size chart popup, Add to Cart / Buy Now |
| `cart.html` | Items with image, size, colour, qty +/-, remove, subtotal, delivery, total |
| `checkout.html` | Name, WhatsApp no. (10-digit Indian check), address, landmark, city, pincode (6-digit), COD / UPI, note |
| `success.html` | Order ID, summary, “sent on WhatsApp” message, re-send button, UPI pay button |
| `about.html` | Shop story, contact cards, Google Map, directions |
| `admin.html` | Password-protected: orders with status, products add/edit/delete/stock, tools |

On every page there is a sticky bottom bar on mobile (Home, Categories, Cart, WhatsApp) and a floating WhatsApp button.

## Go live in 10 minutes

1. **Edit `js/config.js`**: WhatsApp number (`91XXXXXXXXXX`), phone, address, Instagram, UPI ID, delivery charge, map text.
2. **Change the admin password** (default `akash@123`): open `/admin.html` → Settings → Change password, then paste the code into `adminPasswordHash` in `js/config.js`.
3. **Replace the demo products and photos** in `data/products.json` and `assets/img/p/` (see below). The current photos are simple placeholders.
4. **Deploy**
   - **Vercel**: Import the GitHub repo, set *Root Directory* = `akash-garments`, Framework = *Other*, no build command. Deploy.
   - **Netlify**: Add new site from Git, *Base directory* = `akash-garments`, publish directory `.`, no build command.
5. Replace `https://akash-garments.vercel.app` with your real domain in the HTML `<head>` tags (canonical / og:url / og:image), `robots.txt` and `sitemap.xml`.
   WhatsApp and Instagram link previews need the full `og:image` URL.

Run locally: `python3 -m http.server 5173` (or `npm run dev`), then open http://localhost:5173.

## Order flow (WhatsApp)

`checkout.js` → `orders.js`:

1. Validates the form, builds the order and saves it through `db.createOrder()`. That generates the order ID.
2. Opens `https://wa.me/<shop number>?text=<encoded order message>`. The customer just presses **Send**.
3. Goes to `success.html`. If the browser blocked WhatsApp from opening (e.g. Instagram's in-app browser), the success page opens it, and a “Send order on WhatsApp” button is always shown.

Message format:
```
🛍️ New Order – Akash Garments
Order ID: AG-2911-4827
Name: Ravi Kumar
Phone: 9876543210
Items:
1. Cotton Kurta – Size L – Blue – Qty 2 – ₹1,198
Subtotal: ₹1,198
Delivery: FREE
Total: ₹1,198
Payment: COD
Address: House 12, Gandhi Nagar, Sitapur, Pincode: 261001
```

**Order IDs:** without a database, each phone can't know the last order number, so IDs are `AG-<DDMM>-<4 random digits>` so customers' IDs don't clash. With Supabase, IDs come from a database sequence: `AG-1001`, `AG-1002`…

## Products

Each product has these fields: `id, name, category, price, mrp, sizes, colors, images, description, inStock` (plus optional `newArrival`, `bestSeller`, `addedOn`).
Categories: `men, women, kids, ethnic, winter`. Colour names get swatch colours from `colorHex` in `config.js`.

There are three ways to manage products:

- **JSON file (default):** edit `data/products.json` and redeploy.
- **Admin page:** add, edit or delete products and mark them out of stock. Changes save on that device first. Tap **Export products.json** and replace `data/products.json` in the repo so customers see them.
- **Google Sheet (no redeploy):** make a sheet with the column headers above (lists separated by `|`, e.g. `S|M|L`; `inStock` = `TRUE/FALSE`). Then File → Share → Publish to web → CSV, and put the link in `CONFIG.products.sheetCsvUrl` with `source: 'sheet'`.

**Photos:** use WebP at 600×750 (4:5). Admin → Settings → “Photo to WebP” shrinks phone photos in the browser.

## Admin

`/admin.html` (not linked anywhere, `noindex`).
- **Orders:** filter by New / Confirmed / Shipped / Delivered, change status, send a one-tap WhatsApp status message to the customer, export CSV.
  While orders are saved in localStorage, the admin only sees orders placed on the same device. Every order still reaches you on WhatsApp: use **“Add order from WhatsApp”** (paste the message) to track it. Connect Supabase to see all orders automatically.
- **Security note:** the password is checked in the browser, so it keeps casual visitors out but is not strong security. For real protection, use Supabase Auth or Vercel/Netlify password protection on `admin.html`.

## Adding a database later (Supabase / Firebase)

All pages use the `db` object in `js/db.js` and never touch localStorage directly:
`getProducts, saveProducts, createOrder, importOrder, getOrder, listOrders, updateOrder, deleteOrder`.

- **Supabase (ready):** run `supabase/schema.sql`, fill `CONFIG.supabase`, set `products.source = 'supabase'` / `orders.store = 'supabase'`. The adapter is `js/db-supabase.js` (REST, no SDK). Row Level Security lets customers place orders through `place_order()` but not read other people's orders. Admin writes need a Supabase Auth login (see the comments in the file).
- **Firebase:** write `js/db-firebase.js` with the same method names and select it in `db.js`.

## Automatic WhatsApp confirmation to the customer (Interakt / AiSensy / WATI)

Ready to switch on:
1. Get a WhatsApp Business API account with one provider and an approved template, e.g. `order_confirmation`:
   `Hi {{1}}, thank you for shopping at Akash Garments! 🛍️ Your order {{2}} of ₹{{3}} ({{4}}) is received. We will confirm it shortly.`
2. In Vercel/Netlify → Environment Variables, set `WHATSAPP_PROVIDER` (`interakt` | `aisensy` | `wati`) and that provider's keys (listed in `api/_whatsapp.js`). Keys stay on the server, never in the site code.
3. Set `customerNotify.enabled: true` in `js/config.js`.

After every order, `notifyCustomer()` in `js/orders.js` POSTs to `/api/notify-order` (Vercel: `api/notify-order.js`; Netlify: `netlify/functions/notify-order.js`).
Check the provider's current API docs once, because field names sometimes change.

## Styling

Colours: white `#FFFFFF`, maroon `#8B1E3F`, text `#222`. Font: Poppins.
`assets/app.css` is pre-built and committed. If you add new Tailwind classes, rebuild it:
```
npm install
npm run build:css      # or: npm run watch:css
```

## Speed

- About 65 KB for the first load, with no framework or icon font (icons are inline SVG).
- All images are WebP with `loading="lazy"` and fixed sizes, so the layout doesn't jump.
- Banners are CSS gradients, not images.
- Products JSON is preloaded and cached for the session.
- Cache headers are set in `vercel.json` / `netlify.toml`.

## Limits

- Product pages are built in the browser, so a WhatsApp or Instagram preview of a single product link shows the shop's general image and title, not that product.
- Orders and the cart live in the customer's browser until a database is connected.
