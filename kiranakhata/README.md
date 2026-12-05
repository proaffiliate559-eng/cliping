# KiranaKhata: kirana dukaan ka inventory + billing app

Kirana dukaan ke liye **mobile app (PWA)**: stock, bill, udhar aur barcode scanner.
Phone ke browser me kholo, "Add to Home Screen" / "Install" karo, aur ye normal app ki tarah chalta hai.
Bina internet ke bhi chalta hai; net aate hi data cloud me sync ho jata hai.

Look: dukaan ki bahi-khata jaisa. Kaagaz jaisa background, neeli pen ki ink action ke liye, laal ink udhar aur
"khatam" ke liye, cards ki jagah register jaisi lines. App ki bhasha dukaandaar wali Hinglish hai.

## Kya kya hai

| Screen | Features |
|---|---|
| **Home** | Aaj ki sale (UPI / Cash / Udhar), kal se % comparison, udhar baaki, low stock alerts (Restock / Order Now), recent bills |
| **Inventory** | Search (naam / barcode), category filter, Low Stock filter, total stock value, item add / edit / delete, +/- stock, restock sheet, supplier ko WhatsApp order list |
| **Invoice** | Naam ya barcode se item jodo, loose item (bina inventory), qty stepper, customer (naam + mobile), UPI / Cash / Udhar, discount, UPI QR (amount ke saath), Save / Generate Bill, WhatsApp bill share, print |
| **Scan** | Phone camera se barcode scan (EAN-13, UPC, Code-128, QR), torch, "Add to Bill" / "Update Stock" mode, fast billing (scan hote hi bill me), naya barcode mile to "Add New Item" |
| **Bills & Udhar** | Saare bills date-wise, search, udhar baaki list, "Paid by Cash/UPI", bill cancel (stock wapas) |
| **Settings** (header me dukaan ke naam pe tap) | Shop naam, phone, address, UPI ID, low-stock limit, account, sync, Backup / Restore (JSON), sab mitao |

Bill banate hi stock apne aap kam ho jata hai.

## Login, cloud sync aur shared catalog

- **Login:** mobile number se. Do tarike, dono ek hi account kholte hain:
  - **SMS OTP** (Firebase Phone Auth). Firebase setup hone ke baad yahi default hai.
  - **4 ank ka PIN**. SMS ke bina chalta hai; OTP band ho ya SMS na aaye to yahi kaam aata hai.
- **Cloud sync:** items, bills, udhar aur shop settings Supabase me save hote hain. App offline bhi chalta hai;
  internet aate hi sync. Usi number se doosre phone pe login karo to sab data aa jata hai.
- **Shared catalog:** koi bhi dukaan barcode wala item save kare to uska naam + MRP sab dukaanon ke liye
  `catalog` table me chala jata hai. Doosri dukaan wahi barcode scan kare to naam aur MRP apne aap bhar jata hai.
  Catalog me na mile to naam Open Food Facts se dhoondha jata hai (price nahi milta).

Supabase project: `kiranakhata` (ap-south-1). Tables: `stores`, `products`, `bills`, `catalog`, `pin_accounts`.
Har dukaan sirf apna data dekh sakti hai (Row Level Security). Catalog me likhna sirf `contribute_catalog()` se hota hai.

### PIN login
Supabase Edge Function `pin-auth` number + PIN check karta hai (5 galat PIN pe 15 minute lock).
PIN kabhi phone pe save nahi hota. Source: `supabase/functions/pin-auth/`.

**PIN bhool gaye?** Firebase OTP chalu ho to login screen pe "PIN bhool gaye?" dabao: OTP ke baad naya PIN ban jata hai.
Uske bina, Supabase dashboard → SQL Editor me chalao:

```sql
select public.admin_reset_pin('9876543210');
```

Us number pe agla login jo bhi PIN daalega, wahi naya PIN ban jayega.

### SMS OTP chalu karna (Firebase)
Firebase SMS bhejta hai aur OTP check karta hai. Uske baad Edge Function `otp-auth`
(`supabase/functions/otp-auth/`) Firebase ka token Google ki public keys se verify karke
**usi mobile number ka Supabase account** kholta hai. Isliye purane PIN wale users ka data bhi wahi milta hai.
Koi secret key app ya server me nahi daalni padti.

1. https://console.firebase.google.com → **Add project** (Analytics ki zaroorat nahi).
2. **Build → Authentication → Get started → Sign-in method → Phone → Enable**.
3. **Upgrade → Blaze plan** (card lagana padta hai). India SMS ~$0.07 (lagbhag ₹6) per SMS; roz ke pehle 10 SMS free.
   Kharche ki limit ke liye Google Cloud Billing me **Budget alert** laga lo.
4. **Authentication → Settings → Authorized domains** me `kiranakhata-six.vercel.app` jodo (apna domain ho to wo bhi).
5. **Project settings → General → Your apps → Web app (`</>`)** banao. Jo `firebaseConfig` dikhe
   (apiKey, authDomain, projectId, appId…) wo `www/cloud.js` me `const FIREBASE_CONFIG = null;` ki jagah daalo.
   Ye public config hai, secret nahi.
6. Supabase SQL Editor me project ID daalo, taaki server sirf aapke Firebase project ke token maane:

```sql
insert into public.server_secrets(name, value) values ('firebase_project_id', 'APNA-PROJECT-ID')
on conflict (name) do update set value = excluded.value;
```

7. Deploy karo. Login screen pe ab "OTP bhejo" aayega, aur neeche "PIN se login" bhi rahega.

Testing ke liye Firebase → Authentication → Sign-in method → Phone → **Phone numbers for testing** me
ek number + fixed OTP daal sakte ho; us pe SMS nahi jata, paisa nahi lagta.

## Naya dukaandar: setup, hisaab aur plan

**Pehli baar login** karne par dukaandar 2 step ka setup bharta hai:
1. Dukaan ki jaankari: naam, malik ka naam, kis cheez ki dukaan, shehar, area, pincode, pata, UPI ID, aur chahe to map location.
2. Dukaan ka maal: kirana ke ~45 aam saamaan ki list. Rate apne hisaab se badlo, ginti likho, aur "Ginti wale item jodo" dabao. Barcode scan karke ya apna item likh kar bhi jod sakte ho.

**Home par "Dukaan ka hisaab"** dikhta hai: is mahine ki bikri, udhar baaki, stock balance (₹ me) aur kam ya khatam maal. **Poora hisaab** (`#/reports`) me ye sab hai:
- aaj, 7 din, is mahina aur pichhla mahina ki bikri;
- UPI, nakad aur udhar ka hisaab, aur kitna purana udhar wapas mila;
- roz ki bikri ka chart;
- munafa, sabse zyada bikne wala maal, har grahak ka udhar khata (WhatsApp pe yaad dilao) aur Excel (CSV) file. Ye charon Pro me milte hain.

### Plan

| | Free trial | Starter ₹499/mahina | Pro ₹999/mahina |
|---|---|---|---|
| Kitne din | 7 (signup se) | 30 | 30 |
| Item | unlimited | 500 tak | unlimited |
| Ek saath phone | 3 | 1 | 3 |
| Bill, stock, udhar, scan, WhatsApp, UPI QR, backup | haan | haan | haan |
| Munafa, top maal, udhar reminder, Excel file | haan | nahi | haan |

- **Plan khatam hone par** naya bill aur naya maal band ho jaata hai. Purana data, udhar wapas lena aur backup chalte rehte hain.
- **Phone ki limit:** ek naye phone par login karne se wo phone chalu ho jaata hai. Limit se zyada phone ho to sabse purana phone "doosre phone pe chal raha hai" screen dikhata hai.
- Plan aur trial ki taareekh sirf server badal sakta hai (`guard_store_plan` trigger). App ise khud nahi badal sakti.

### Razorpay chalu karna (online payment)

Jab tak ye nahi hota, "Plan lo" dabane par app kehti hai "Online payment abhi chalu nahi hua".

1. razorpay.com par account banao aur KYC poori karo. Pehle **Test mode** me try karo (key `rzp_test_` se shuru hoti hai).
2. Razorpay Dashboard → Account & Settings → API Keys → key banao.
3. Supabase Dashboard → Edge Functions → **Secrets** me ye daalo (chat me kabhi mat bhejo):
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET`
   - `RAZORPAY_WEBHOOK_SECRET` (step 4 wala)
4. Razorpay → Webhooks → Add:
   - URL: `https://ogjpelldfhewalxjttxi.supabase.co/functions/v1/billing?webhook`
   - Event: `order.paid`
   - Secret: koi lamba password. Yahi step 3 me `RAZORPAY_WEBHOOK_SECRET` me daalo.
5. Test card ya UPI se ₹499 ka payment karo. Plan turant "Starter" ho jayega.
6. Sab sahi chale to Live mode ki keys se step 2–4 dobara karo.

Payment ke baad app signature check karti hai (`billing` function, action `verify`). Agar phone beech me band ho jaye, to Razorpay ka webhook plan chalu kar deta hai. Ek payment do baar gine nahi jaata.

**Haath se plan dena** (jaise nakad me paisa liya ho), Supabase SQL editor me:
```sql
select admin_set_plan('98xxxxxxxx', 'pro', 30);   -- 'starter' / 'pro' / 'trial' (trial badhana), kitne din
```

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

`localhost` pe camera bhi chalta hai. Rang, font (Hind) aur spacing `tailwind.config.js` me hain.

## Files

```
kiranakhata/
  tailwind.config.js   rang, font, spacing
  supabase/functions/  pin-auth (PIN login), otp-auth (Firebase OTP -> Supabase session), billing (Razorpay)
  src/input.css        base styles, sheet/toast/scanner animation, print layout
  www/                 yahi deploy karna hai
    index.html
    app.js             poora app (screens, data, scanner, billing)
    cloud.js           login, sync, shared catalog, plan aur phone limit
    business.js        setup, hisaab (reports), plan, Razorpay payment, plan ke hisaab se lock
    styles.css         built Tailwind CSS
    sw.js              offline cache
    manifest.webmanifest, icons/
    vendor/            ZXing (barcode decoder), qrcode-generator (UPI QR)
```

Scanner pehle browser ka built-in `BarcodeDetector` use karta hai (Android Chrome), na mile to ZXing (iPhone ke liye).
Data `localStorage` me rehta hai, isliye browser data clear karne se pehle **Backup** le lo.
