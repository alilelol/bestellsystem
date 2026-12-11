"use client";
import { useCallback, useEffect, useState } from "react";
import type { CartLineInput } from "@/lib/types";

export type CartLine = CartLineInput & { key: string };

export type OrderMode = "delivery" | "pickup";

type Saved = { lines: CartLine[]; mode: OrderMode; postcode: string };

const read = (k: string): Saved | null => {
  try {
    const raw = localStorage.getItem(k);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
};

/** Cart state for one restaurant, remembered in the browser. */
export function useCart(restaurantId: string, defaultMode: OrderMode) {
  const storageKey = `cart:${restaurantId}`;
  const [lines, setLines] = useState<CartLine[]>([]);
  const [mode, setMode] = useState<OrderMode>(defaultMode);
  const [postcode, setPostcode] = useState("");
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // Restoring from localStorage after hydration (server has no access to it).
    const saved = read(storageKey);
    if (saved) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLines(saved.lines ?? []);
      if (saved.mode) setMode(saved.mode);
      setPostcode(saved.postcode ?? "");
    }
    setLoaded(true);
  }, [storageKey]);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify({ lines, mode, postcode } satisfies Saved));
    } catch {
      /* storage unavailable: cart just isn't remembered */
    }
  }, [loaded, storageKey, lines, mode, postcode]);

  const add = useCallback((line: CartLineInput) => {
    setLines((prev) => {
      const sameKey = (l: CartLine) =>
        l.item_id === line.item_id &&
        (l.note ?? "") === (line.note ?? "") &&
        [...l.option_ids].sort().join() === [...line.option_ids].sort().join();
      const existing = prev.find(sameKey);
      if (existing) return prev.map((l) => (l === existing ? { ...l, quantity: Math.min(50, l.quantity + line.quantity) } : l));
      return [...prev, { ...line, key: crypto.randomUUID() }];
    });
  }, []);

  const setQuantity = useCallback((key: string, quantity: number) => {
    setLines((prev) => (quantity <= 0 ? prev.filter((l) => l.key !== key) : prev.map((l) => (l.key === key ? { ...l, quantity } : l))));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  return { lines, add, setQuantity, clear, mode, setMode, postcode, setPostcode, loaded };
}
