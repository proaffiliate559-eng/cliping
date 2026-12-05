"use client";

import { Minus, Plus } from "lucide-react";
import { useCart } from "@/lib/cart";

export function AddButton({ id, name, compact }: { id: string; name: string; compact?: boolean }) {
  const cart = useCart();
  const qty = cart.qty(id);
  const h = compact ? "h-10" : "h-10";

  if (qty === 0) {
    return (
      <button
        onClick={() => cart.add(id)}
        className={`${h} inline-flex items-center gap-1.5 rounded-full bg-orange pl-4 pr-[18px] text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-orange-dark`}
        aria-label={`Add ${name} to cart`}
      >
        <Plus className="size-4" strokeWidth={2.6} /> Add
      </button>
    );
  }
  return <QtyStepper id={id} name={name} className={h} />;
}

export function QtyStepper({ id, name, className = "h-10" }: { id: string; name: string; className?: string }) {
  const cart = useCart();
  const qty = cart.qty(id);
  return (
    <div className={`${className} inline-flex items-center rounded-full border-[1.5px] border-orange bg-white`}>
      <button onClick={() => cart.dec(id)} className="grid h-full w-9 place-items-center rounded-full text-orange hover:bg-orange/10" aria-label={`Remove one ${name}`}>
        <Minus className="size-4" strokeWidth={2.6} />
      </button>
      <span className="min-w-6 text-center text-sm font-bold tabular-nums" aria-live="polite">{qty}</span>
      <button onClick={() => cart.add(id)} className="grid h-full w-9 place-items-center rounded-full text-orange hover:bg-orange/10" aria-label={`Add one more ${name}`}>
        <Plus className="size-4" strokeWidth={2.6} />
      </button>
    </div>
  );
}
