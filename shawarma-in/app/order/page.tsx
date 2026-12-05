import type { Metadata } from "next";
import { PageHero } from "@/components/ui";
import { OrderView } from "./order-view";

export const metadata: Metadata = { title: "Order", description: "Order shawarma.in for delivery or pickup in Changaramkulam." };

export default function OrderPage() {
  return (
    <>
      <PageHero eyebrow="Checkout" title="Your Order" intro="Review your cart, choose delivery or pickup, and we'll start carving." />
      <OrderView />
    </>
  );
}
