import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { Nav } from "@/components/nav";

export const metadata: Metadata = {
  title: "ClipKaro — Views ke hisaab se kamao",
  description: "India ka clipping marketplace: brands sirf verified views ka paisa dete hain, clippers UPI me kamaate hain.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = { themeColor: "#09090d", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="hi-Latn">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="min-h-dvh pb-20 md:pb-0">
        <StoreProvider>
          <Nav />
          <main>{children}</main>
        </StoreProvider>
      </body>
    </html>
  );
}
