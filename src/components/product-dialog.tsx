"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { ALLERGENS } from "@/lib/format";
import type { MenuProduct } from "@/lib/site-data";
import { AddButtons, priceLabel } from "./add-buttons";
import { Chili } from "./menu-ui";

// Native <dialog>: Esc, focus trapping and the backdrop come from the browser.
// Mounted only while open, so the menu does not carry 60 hidden dialogs.
export function ProductDialog({
  product,
  accent,
  add,
  addedId,
  onClose,
}: {
  product: MenuProduct;
  accent: string;
  add: (variantId: number) => void;
  addedId: number | null;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    // No close() in cleanup: it would fire onClose (and unmount us) when React
    // re-runs effects in development; removing the element closes it anyway.
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const allergens = product.allergens.split(",").filter(Boolean);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      // Click on the backdrop (outside the panel) closes the dialog.
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      aria-labelledby={`dialog-title-${product.id}`}
      // Focus the dialog itself on open, not the close button (avoids a focus ring on touch devices).
      autoFocus
      tabIndex={-1}
      className="m-auto max-h-[92dvh] overscroll-none outline-none w-[min(34rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl bg-white p-0 text-fg shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
    >
      <div className="max-h-[92dvh] overflow-y-auto overscroll-none outline-none">
        {/* The photo keeps its own aspect ratio (no letterbox bars); very tall ones are cropped to fit the screen. */}
        <div className="relative w-full bg-black">
          {product.imageUrl ? (
            <Image
              src={product.imageUrl}
              alt={product.name}
              width={0}
              height={0}
              sizes="(min-width: 640px) 34rem, 100vw"
              className="block h-auto max-h-[55dvh] w-full object-cover"
            />
          ) : (
            <div className="grid aspect-[4/3] w-full place-items-center text-6xl">🍕</div>
          )}
          <button
            type="button"
            onClick={() => ref.current?.close()}
            className="absolute top-3 right-3 grid size-10 place-items-center rounded-full bg-white/90 text-xl text-fg shadow outline-none hover:bg-white focus-visible:ring-2 focus-visible:ring-accent"
            aria-label="Zavřít"
          >
            ×
          </button>
        </div>
        <div className="h-1.5" style={{ backgroundColor: accent }} />

        <div className="space-y-5 p-5 sm:p-6">
          <div>
            <div className="flex items-start justify-between gap-4">
              <h2 id={`dialog-title-${product.id}`} className="text-2xl leading-tight font-extrabold tracking-tight uppercase">
                {product.number != null && <span className="text-muted">{product.number}. </span>}
                {product.name}
                <Chili level={product.spicy} className="ml-2 align-[-0.1em]" />
              </h2>
              <p className="shrink-0 pt-1 text-lg font-extrabold whitespace-nowrap">
                {priceLabel(product)} <span className="font-medium text-muted">Kč</span>
              </p>
            </div>
            {product.description && <p className="mt-2 leading-relaxed text-fg/80">{product.description}</p>}
          </div>

          <AddButtons product={product} accent={accent} add={add} addedId={addedId} large />

          <div className="border-t border-line pt-4 text-sm">
            <p className="mb-2 font-extrabold uppercase">Alergeny</p>
            {allergens.length > 0 ? (
              <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                {allergens.map((n) => (
                  <li key={n} className="flex gap-2">
                    <span className="w-5 shrink-0 font-bold" style={{ color: accent }}>
                      {n}
                    </span>
                    <span className="text-fg/80">{ALLERGENS[n] ?? ""}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">Bez alergenů.</p>
            )}
            {product.ageRestricted && <p className="mt-3 font-semibold text-accent">Prodej pouze osobám starším 18 let.</p>}
          </div>
        </div>
      </div>
    </dialog>
  );
}
