# KiranaKhata: kirana dukaan ka inventory + billing app

Aapke diye hue design (Home, Inventory, Invoice, Barcode Scanner) se bana **mobile app (PWA)**.
Phone ke browser me kholo, "Add to Home Screen" / "Install" karo, aur ye normal app ki tarah chalta hai.
Internet ki zaroorat nahi: sara data phone me hi save hota hai.

## Kya kya hai

| Screen | Features |
|---|---|
| **Home** | Aaj ki sale (UPI / Cash / Udhar), kal se % comparison, udhar baaki, low stock alerts (Restock / Order Now), recent bills |
| **Inventory** | Search (naam / barcode), category filter, Low Stock filter, total stock value, item add / edit / delete, +/- stock, restock sheet, supplier ko WhatsApp order list |
| **Invoice** | Naam ya barcode se item jodo, loose item (bina inventory), qty stepper, customer (naam + mobile), UPI / Cash / Udhar, discount, UPI QR (amount ke saath), Save / Generate Bill, WhatsApp bill share, print |
| **Scan** | Phone camera se barcode scan (EAN-13, UPC, Code-128, QR), torch, "Add to Bill" / "Update Stock" mode, fast billing (scan hote hi bill me), naya barcode mile to "Add New Item" |
| **Bills & Udhar** | Saare bills date-wise, search, udhar baaki list, "Paid by Cash/UPI", bill cancel (stock wapas) |
| **Settings** (header me dukaan ke naam pe tap) | Shop naam, phone, address, UPI ID, low-stock limit, Backup / Restore (JSON), demo data, fresh start |

Bill banate hi stock apne aap kam ho jata hai.

## Login, cloud sync aur shared catalog (v1.1)

- **Login:** mobile number + OTP (Supabase Auth). Har mobile number = ek dukaan (store).
- **Cloud sync:** items, bills, udhar aur shop settings Supabase me save hote hain. App offline bhi chalta hai;
  internet aate hi sync. Usi number se doosre phone pe login karo to sab data aa jata hai.
- **Shared catalog:** koi bhi dukaan barcode wala item save kare to uska naam + MRP sab dukaanon ke liye
  `catalog` table me chala jata hai. Doosri dukaan wahi barcode scan kare to naam aur MRP apne aap bhar jata hai.
  Catalog me na mile to naam Open Food Facts se dhoondha jata hai (price nahi milta).

Supabase project: `kiranakhata` (ap-south-1). Tables: `stores`, `products`, `bills`, `catalog`.
Har dukaan sirf apna data dekh sakti hai (Row Level Security). Catalog me likhna sirf `contribute_catalog()` se hota hai.

### Abhi ka login: mobile number + 4 ank ka PIN
SMS provider ke bina chalta hai. Supabase Edge Function `pin-auth` number + PIN check karta hai
(5 galat PIN pe 15 minute lock). PIN kabhi phone pe save nahi hota.

**PIN bhool gaye?** Supabase dashboard → SQL Editor me chalao:

```sql
select public.admin_reset_pin('9876543210');
```

Us number pe agla login jo bhi PIN daalega, wahi naya PIN ban jayega.

### Baad me SMS OTP pe shift karna
1. Supabase → Authentication → Sign In / Providers → **Phone** enable karo, SMS provider jodo
   (Twilio Verify, Twilio, MessageBird, Vonage, Textlocal). India me DLT registration chahiye hota hai.
2. `www/cloud.js` me `const AUTH_MODE = 'pin'` ko `'otp'` karo aur deploy karo.
Purane PIN wale accounts me mobile number pehle se juda hai, isliye OTP se login karne pe wahi dukaan khulegi.

## Phone pe kaise chalaye

Camera aur install ke liye app **https** link pe hona chahiye. `www/` folder ko kisi bhi static host pe daal do
(Vercel, Netlify, GitHub Pages, Firebase Hosting), phir phone ke Chrome me link kholo:

- Android Chrome: menu ⋮ → **Install app** (ya Settings me "Install App on Phone" button)
- iPhone Safari: Share → **Add to Home Screen**

Vercel pe: project ka *Root Directory* `kiranakhata/www` rakho, framework "Other", build command khaali.

### Play Store APK chahiye?
Hosted https link ko [PWABuilder](https://www.pwabuilder.com) me daalo → Android package download karo.
Ye app ko Trusted Web Activity APK/AAB me wrap kar deta hai.

## Local pe chalana / badalna

```bash
cd kiranakhata
npm install
npm run build      # Tailwind CSS + vendor files banata hai (www/styles.css, www/vendor/)
npm run serve      # http://localhost:5173
```

`localhost` pe camera bhi chalta hai. Design tokens `tailwind.config.js` me hain (design system se same).

## Files

```
kiranakhata/
  tailwind.config.js   design system tokens
  src/input.css        base styles, sheet/toast/scanner animation, print layout
  www/                 yahi deploy karna hai
    index.html
    app.js             poora app (screens, data, scanner, billing)
    styles.css         built Tailwind CSS
    sw.js              offline cache
    manifest.webmanifest, icons/
    vendor/            ZXing (barcode decoder), qrcode-generator (UPI QR)
```

Scanner pehle browser ka built-in `BarcodeDetector` use karta hai (Android Chrome), na mile to ZXing (iPhone ke liye).
Data `localStorage` me rehta hai, isliye browser data clear karne se pehle **Backup** le lo.
