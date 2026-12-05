import type { Metadata } from "next";
import { PageHero } from "@/components/ui";
import { MenuView } from "./menu-view";

export const metadata: Metadata = {
  title: "Menu",
  description: "Shawarma, loaded fries boxes, sides and shakes. Order online from shawarma.in, Changaramkulam.",
};

export default function MenuPage() {
  return (
    <>
      <PageHero eyebrow="Authentic Shawarma" title="Menu" intro="Freshly carved, boldly seasoned, made to order. Pick your favourites and we'll get rolling." />
      <MenuView />
    </>
  );
}
