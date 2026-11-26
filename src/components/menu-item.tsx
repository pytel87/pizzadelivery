"use client";

import Image from "next/image";
import { useState } from "react";
import type { MenuProduct } from "@/lib/site-data";
import { AddButtons, priceLabel, useAddToCart } from "./add-buttons";
import { Chili } from "./menu-ui";
import { ProductDialog } from "./product-dialog";

// One row of the menu, laid out like the printed menu:
//   (photo)  1. MARGHERITA 🌶              139 / 199 Kč
//            Rajčatová omáčka, mozzarella…
//            [+ 23 cm 139 Kč] [+ 34 cm 199 Kč]
// The photo and name open the detail with the full photo and allergens.
export function MenuItem({ product, accent }: { product: MenuProduct; accent: string }) {
  const { add, addedId } = useAddToCart(product);
  const [detailOpen, setDetailOpen] = useState(false);

  return (
    <article className={`flex gap-4 border-b border-line py-5 ${product.isAvailable ? "" : "opacity-55"}`}>
      <button
        type="button"
        onClick={() => setDetailOpen(true)}
        className="relative size-18 shrink-0 overflow-hidden rounded-full bg-black ring-1 ring-black/5 transition-transform hover:scale-105 sm:size-20"
        aria-label={`Detail: ${product.name}`}
      >
        {product.imageUrl && <Image src={product.imageUrl} alt="" fill sizes="80px" className="object-cover" />}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-extrabold tracking-tight uppercase">
            <button type="button" onClick={() => setDetailOpen(true)} className="text-left uppercase hover:underline">
              {product.number != null && <span className="text-muted">{product.number}. </span>}
              {product.name}
            </button>
            <Chili level={product.spicy} className="ml-1.5 align-[-0.15em]" />
          </h3>
          <p className="shrink-0 font-extrabold whitespace-nowrap">
            {priceLabel(product)} <span className="font-medium text-muted">Kč</span>
          </p>
        </div>
        {product.description && <p className="mt-1 text-sm leading-snug text-fg/70">{product.description}</p>}
        <div className="mt-3">
          <AddButtons product={product} accent={accent} add={add} addedId={addedId} />
        </div>
      </div>

      {detailOpen && (
        <ProductDialog product={product} accent={accent} add={add} addedId={addedId} onClose={() => setDetailOpen(false)} />
      )}
    </article>
  );
}
