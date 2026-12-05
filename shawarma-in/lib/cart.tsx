"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { findItem, type MenuItem } from "./menu";

type Lines = Record<string, number>;
type CartLine = { item: MenuItem; qty: number };

type Cart = {
  lines: CartLine[];
  count: number;
  total: number;
  ready: boolean;
  qty: (id: string) => number;
  add: (id: string, n?: number) => void;
  dec: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const CartContext = createContext<Cart | null>(null);
const KEY = "shawarma-in-cart";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [raw, setRaw] = useState<Lines>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY);
      if (saved) setRaw(JSON.parse(saved));
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (ready) localStorage.setItem(KEY, JSON.stringify(raw));
  }, [raw, ready]);

  const add = useCallback((id: string, n = 1) => setRaw((r) => ({ ...r, [id]: (r[id] ?? 0) + n })), []);
  const dec = useCallback(
    (id: string) =>
      setRaw((r) => {
        const next = { ...r };
        if ((next[id] ?? 0) <= 1) delete next[id];
        else next[id] -= 1;
        return next;
      }),
    [],
  );
  const remove = useCallback((id: string) => setRaw(({ [id]: _, ...rest }) => rest), []);
  const clear = useCallback(() => setRaw({}), []);

  const value = useMemo<Cart>(() => {
    const lines = Object.entries(raw)
      .map(([id, qty]) => ({ item: findItem(id), qty }))
      .filter((l): l is CartLine => !!l.item && l.qty > 0);
    return {
      lines,
      count: lines.reduce((s, l) => s + l.qty, 0),
      total: lines.reduce((s, l) => s + l.qty * l.item.price, 0),
      ready,
      qty: (id) => raw[id] ?? 0,
      add,
      dec,
      remove,
      clear,
    };
  }, [raw, ready, add, dec, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
