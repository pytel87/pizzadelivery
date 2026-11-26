"use client";

import { useState } from "react";
import { cart } from "@/lib/cart-store";
import type { MenuProduct } from "@/lib/site-data";

export function useAddToCart(product: MenuProduct) {
  const [addedId, setAddedId] = useState<number | null>(null);
  function add(variantId: number) {
    const variant = product.variants.find((v) => v.id === variantId)!;
    cart.add({
      variantId: variant.id,
      productId: product.id,
      name: product.name,
      variantName: variant.name,
      price: variant.price,
      imageUrl: product.imageUrl,
      ageRestricted: product.ageRestricted,
    });
    setAddedId(variantId);
    setTimeout(() => setAddedId((current) => (current === variantId ? null : current)), 1200);
  }
  return { add, addedId };
}

export function priceLabel(product: MenuProduct) {
  return product.variants.map((v) => v.price).join(" / ");
}

export function AddButtons({
  product,
  accent,
  add,
  addedId,
  large = false,
}: {
  product: MenuProduct;
  accent: string;
  add: (variantId: number) => void;
  addedId: number | null;
  large?: boolean;
}) {
  if (!product.isAvailable) {
    return <span className="text-sm font-semibold text-muted">Momentálně vyprodáno</span>;
  }
  const single = product.variants.length === 1;
  return (
    <div className="flex flex-wrap gap-2">
      {product.variants.map((v) => {
        const isAdded = addedId === v.id;
        return (
          <button
            key={v.id}
            type="button"
            onClick={() => add(v.id)}
            aria-label={`Přidat ${product.name}${v.name ? ` ${v.name}` : ""} do košíku`}
            className={`inline-flex items-center gap-1.5 rounded-full border font-semibold transition-colors ${
              large ? "px-5 py-2.5" : "px-3 py-1 text-sm"
            } ${isAdded ? "border-ok bg-ok text-white" : "border-line bg-white hover:border-fg"}`}
          >
            {isAdded ? (
              "✓ Přidáno"
            ) : (
              <>
                <span className="text-base leading-none font-bold" style={{ color: accent }}>
                  +
                </span>
                {single ? v.name || "Do košíku" : v.name}
                {(!single || large) && (
                  // The row already shows the prices; on phones the buttons stay on one line.
                  <span className={`font-normal text-muted ${large ? "" : "hidden sm:inline"}`}>{v.price}&nbsp;Kč</span>
                )}
              </>
            )}
          </button>
        );
      })}
    </div>
  );
}
