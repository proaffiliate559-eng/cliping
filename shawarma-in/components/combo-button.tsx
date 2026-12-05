"use client";

import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart";
import { COMBO } from "@/lib/menu";
import { Btn } from "./ui";

export function ComboButton({ className = "", variant = "white" }: { className?: string; variant?: "white" | "primary" }) {
  const cart = useCart();
  const router = useRouter();
  return (
    <Btn variant={variant} arrow size="lg" className={className} onClick={() => { cart.add(COMBO.id); router.push("/order"); }}>
      Order Now
    </Btn>
  );
}
