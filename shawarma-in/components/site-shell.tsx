"use client";

import { usePathname } from "next/navigation";

/** Public-site chrome (promo bar, header, footer, mobile bar). Hidden inside /admin. */
export function SiteShell({ promo, header, footer, bottomBar, children }: {
  promo: React.ReactNode; header: React.ReactNode; footer: React.ReactNode; bottomBar: React.ReactNode; children: React.ReactNode;
}) {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return <>{children}</>;
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-orange focus:px-4 focus:py-2 focus:text-white">Skip to content</a>
      {promo}
      {header}
      <main id="main">{children}</main>
      {footer}
      {bottomBar}
    </>
  );
}
