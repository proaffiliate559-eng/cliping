import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/lib/cart";
import { ContentProvider } from "@/lib/content/context";
import { getContent } from "@/lib/content/server";
import { Header, PromoBar } from "@/components/header";
import { Footer } from "@/components/footer";
import { MobileOrderBar } from "@/components/mobile-order-bar";
import { SiteShell } from "@/components/site-shell";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  style: ["normal"],
  variable: "--font-jakarta",
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  const { settings: s } = await getContent();
  return {
    title: { default: `${s.name} | ${s.tagline} in ${s.area || "Kerala"}`, template: `%s | ${s.name}` },
    description: s.description,
    openGraph: { title: s.name, description: s.description, siteName: s.name, locale: "en_IN", type: "website" },
  };
}

export const viewport: Viewport = { themeColor: "#F75E01", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const content = await getContent();
  return (
    <html lang="en" className={jakarta.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="font-sans">
        <ContentProvider value={content}>
          <CartProvider>
            <SiteShell promo={<PromoBar />} header={<Header />} footer={<Footer />} bottomBar={<MobileOrderBar />}>
              {children}
            </SiteShell>
          </CartProvider>
        </ContentProvider>
      </body>
    </html>
  );
}
