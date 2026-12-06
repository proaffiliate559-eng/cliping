"use client";

import { useRouter } from "next/navigation";
import { useCart } from "@/lib/cart";
import { COMBO_ID } from "@/lib/menu";
import { Btn } from "./ui";

/** Adds the combo to the cart and goes straight to checkout. */
export function ComboButton({ className = "", label = "Grab the Deal" }: { className?: string; label?: string }) {
  const cart = useCart();
  const router = useRouter();
  return (
    <Btn className={className} onClick={() => { cart.add(COMBO_ID); router.push("/order"); }}>
      {label}
    </Btn>
  );
}
