# shawarma.in website

Responsive, mobile-first restaurant site for **shawarma.in**, Changaramkulam, Kerala.
Next.js 15 (App Router) + Tailwind CSS 4 + Lucide icons. Font: Plus Jakarta Sans.

```bash
cd shawarma-in
npm install
npm run dev   # http://localhost:3000
```

On Vercel: import the repo and set **Root Directory** to `shawarma-in`.

### Hostinger (Node.js hosting)
The site now includes a CMS admin (`/admin`), so it needs **Node.js hosting**: a Hostinger plan with
Node.js web apps (Business / Cloud) or a VPS. The old static-zip upload to `public_html` cannot run the admin.
See **[Content management (admin)](#content-management-admin)** below for the full setup.

## Pages
`/` Home · `/menu` Menu (sticky tabs, cart) · `/order` Checkout · `/about` · `/contact` (Locations & Contact) · `/privacy` · `/terms` · `/refund`

## Replace before launch
All of these can be changed in the admin at `/admin` (no code changes):

| What | Admin page |
|---|---|
| Fries box & sides photos, drink prices | Menu & prices |
| Combo price, promo code | Offers |
| Swiggy / Zomato / App Store / Play Store / Facebook / YouTube links | Brand & contact |
| Customer reviews (placeholders) | Homepage |

Legal text (placeholders) is still in code: `app/privacy`, `app/terms`, `app/refund`.

## Logo & photos (from the brand book)
Logo files in `public/` are vector traces of the brand-book logo: `logo.svg` (stacked, orange),
`logo-white.svg`, `logo-charcoal.svg`, `logo-horizontal(-white).svg`, `logo-icon(-white).svg`; favicon `app/icon.svg`.
UI follows the Figma file "Shawarma.in — Website UI" (desktop 1440 + mobile 390). Figma assets
(logo, hero, menu and combo photos, veg marks) are in `public/figma/`. The built-in content (used until
something is published from the admin) is in `lib/content/defaults.ts`.

Photos in `public/images/` are cropped from the brand book (web resolution). Swap in original high-res
files with the same names when available.

## How ordering works
The cart is stored in the browser. "Place order" and the contact form open WhatsApp
(+91 9999 66 33 22) with the order or message pre-filled; there is no backend or payment yet.

## Brand
Colours are CSS variables in `app/globals.css` (`--orange`, `--ivory`, `--beige`, …) and Tailwind
utilities (`bg-orange`, `text-charcoal`, …). Headline classes: `.h1`, `.h2`, `.eyebrow`.

## Content management (admin)

`/admin` is a mobile-friendly CMS for the logo, homepage banners and text, menu items and prices, offers,
contact details, about page and gallery. Changes are saved as **drafts** and go live when an admin presses
**Publish**: the site refreshes its cached pages within seconds, with **no rebuild or redeploy**.

**How it works**
- Content is stored in Supabase (`site_content` table, one JSON document per section, with `draft` and
  `published` versions). Every publish keeps the previous version in `site_content_history`.
- Images go to the Supabase Storage bucket `site-media`. Uploads are checked (real file type from the
  file bytes, 10 MB max, minimum size per use) and optimised on the server: rotated upright, resized,
  converted to WebP and stripped of EXIF/GPS data.
- Every edit is validated (prices, phone numbers, links, Google Maps embeds), and the public site checks
  content again before showing it. If Supabase is unreachable or a section is invalid, the built-in
  content is shown instead, so the website never breaks.
- Security: Supabase Auth logins; roles in `admin_users`; Row Level Security on every table and on storage.
  Visitors can only read *published* content. **Editors** can edit drafts and upload images.
  **Admins** can also publish, delete images and manage the team. There is always at least one admin.
  Only the public anon key is used; the service-role key is never needed.

### 1. Set up Supabase (once)
1. Create a project at [supabase.com](https://supabase.com) (the free plan is fine).
2. **SQL Editor** → paste and run `supabase/migrations/20261206000000_cms.sql`. It can be re-run safely.
3. **Authentication → Users → Add user**: create your login (email + password, tick *Auto confirm*).
4. Make yourself admin in the **SQL Editor** (use your email):
   ```sql
   insert into public.admin_users (user_id, role)
   select id, 'admin' from auth.users where email = 'you@example.com';
   ```
5. **Authentication → Sign In / Providers**: turn **off** “Allow new users to sign up”. You add staff yourself.
6. **Authentication → URL Configuration**: set *Site URL* to `https://your-domain` and add
   `https://your-domain/admin/auth/callback` to *Redirect URLs* (used by “Forgot password”).
7. **Project Settings → API**: copy the *Project URL* and the *anon / publishable* key.

To add staff later: create their login (step 3), then add their email in the admin under **Team**.

### 2. Environment variables
Copy `.env.example` to `.env.local` for local development, or set them in your host's panel:

```
NEXT_PUBLIC_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

They are read **at build time**, so set them before `npm run build` (and rebuild if you change them).
Without them the site still works on its built-in content and `/admin` shows setup instructions.

### 3. Deploy on Hostinger (Node.js)
Requires Node.js **20.9 or newer**.

**Node.js web app (hPanel → Websites → Add website → Node.js Apps)**
1. Connect this GitHub repo (or upload a zip of the `shawarma-in` folder, without `node_modules`, `.next` and `out`).
2. Framework: **Next.js**, Node.js 20 or 22, build command `npm run build`, start command `npm start`.
   The app lives in the `shawarma-in` folder: if you connect the whole repo, set that as the root/app
   directory, or upload a zip of just that folder.
3. Add the two environment variables from step 2, then deploy.
4. Connect your domain and enable SSL in hPanel.

Every later push to GitHub (or new upload) redeploys. Content edits in `/admin` do **not** need a redeploy.

**VPS**
```bash
cd shawarma-in
cp .env.example .env.local   # fill in the two values
npm ci
npm run build
npm start                    # port 3000 (PORT=xxxx npm start to change). Use pm2 or systemd to keep it running,
                             # and Nginx in front for the domain + SSL.
```

### Local development
```bash
cd shawarma-in
cp .env.example .env.local   # optional: without it the admin shows setup instructions
npm install
npm run dev                  # site: http://localhost:3000 · admin: http://localhost:3000/admin
npm run typecheck
```

### Code map
| Path | What |
|---|---|
| `supabase/migrations/…_cms.sql` | Tables, roles, RLS policies, publish function, storage bucket |
| `lib/content/` | Content schemas (validation), built-in defaults, cached loader for the public site |
| `app/admin/`, `components/admin/` | Admin pages, editors, server actions (save, publish, media, team) |
| `app/api/admin/upload/route.ts` | Image validation and optimisation (sharp) |
| `middleware.ts` | Keeps signed-out visitors out of `/admin` and refreshes the session |
