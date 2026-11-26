"use client";

import { useSyncExternalStore } from "react";

// Cart lives in localStorage. Prices here are only for display; the server
// re-prices every line from the database when the order is placed.
export type CartItem = {
  variantId: number;
  productId: number;
  name: string;
  variantName: string;
  price: number;
  quantity: number;
  imageUrl: string | null;
  ageRestricted: boolean;
};

const STORAGE_KEY = "pd-cart-v1";
const EMPTY: CartItem[] = [];
let items: CartItem[] = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    items = Array.isArray(parsed) ? parsed : [];
  } catch {
    items = [];
  }
  window.addEventListener("storage", (e) => {
    if (e.key !== STORAGE_KEY) return;
    loaded = false;
    load();
    emit();
  });
}

function emit() {
  for (const listener of listeners) listener();
}

function save(next: CartItem[]) {
  items = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode / storage full: cart still works for this page view.
  }
  emit();
}

function subscribe(listener: () => void) {
  load();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  load();
  return items;
}

export const cart = {
  add(item: Omit<CartItem, "quantity">, quantity = 1) {
    const existing = items.find((i) => i.variantId === item.variantId);
    save(
      existing
        ? items.map((i) =>
            i.variantId === item.variantId ? { ...i, quantity: Math.min(i.quantity + quantity, 50) } : i,
          )
        : [...items, { ...item, quantity }],
    );
  },
  setQuantity(variantId: number, quantity: number) {
    save(
      quantity <= 0
        ? items.filter((i) => i.variantId !== variantId)
        : items.map((i) => (i.variantId === variantId ? { ...i, quantity: Math.min(quantity, 50) } : i)),
    );
  },
  clear() {
    save([]);
  },
};

export function useCart() {
  const current = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
  const count = current.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = current.reduce((sum, i) => sum + i.price * i.quantity, 0);
  return { items: current, count, subtotal };
}

// True only after hydration, so cart-dependent UI does not flash on the server render.
export function useHydrated() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}
