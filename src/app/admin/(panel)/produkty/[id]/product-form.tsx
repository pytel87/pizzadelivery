"use client";

import { useActionState, useState, useTransition } from "react";
import { FormStatus, submitWithoutReset, Toggle } from "@/components/admin/form-status";
import { ImageInput } from "@/components/admin/image-input";
import type { Product } from "@/db/schema";
import { ALLERGENS } from "@/lib/format";
import { deleteProduct, saveProduct } from "../../../actions";

type Variant = { id: number | null; name: string; price: number };

const PRESETS: { label: string; variants: string[] }[] = [
  { label: "Pizza 23 / 34 cm", variants: ["23 cm", "34 cm"] },
  { label: "Samostatně / V menu", variants: ["Samostatně", "V menu"] },
];

export function ProductForm({
  product,
  variants: initialVariants,
  categories,
  defaultCategoryId,
}: {
  product: Product | null;
  variants: Variant[];
  categories: { id: number; name: string }[];
  defaultCategoryId?: number;
}) {
  const [state, action, pending] = useActionState(saveProduct, null);
  const [variants, setVariants] = useState<Variant[]>(initialVariants);
  const [deleting, startDelete] = useTransition();
  const allergens = new Set((product?.allergens ?? "").split(",").filter(Boolean));

  function updateVariant(index: number, patch: Partial<Variant>) {
    setVariants((list) => list.map((v, i) => (i === index ? { ...v, ...patch } : v)));
  }

  function applyPreset(names: string[]) {
    setVariants((list) => names.map((name, i) => ({ id: list[i]?.id ?? null, name, price: list[i]?.price ?? 0 })));
  }

  return (
    <form onSubmit={submitWithoutReset(action)} className="space-y-6">
      <input type="hidden" name="id" value={product?.id ?? ""} />
      <input type="hidden" name="variants" value={JSON.stringify(variants)} />

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
        <div className="grid items-end gap-4 sm:grid-cols-[1fr_100px]">
          <label>
            <span className="label">Název</span>
            <input name="name" className="input" defaultValue={product?.name} required />
          </label>
          <label>
            <span className="label">Číslo</span>
            <input name="number" type="number" className="input" defaultValue={product?.number ?? ""} placeholder="–" />
          </label>
        </div>
        <label className="block">
          <span className="label">Podskupina v kategorii (nepovinné)</span>
          <input name="subgroup" className="input" defaultValue={product?.subgroup ?? ""} placeholder="např. Klasické, Oblíbené, Srdcovky" />
          <span className="mt-1 block text-xs text-muted">Jídla se stejnou podskupinou jdoucí po sobě dostanou společný podnadpis.</span>
        </label>
        <label className="block">
          <span className="label">Složení / popis</span>
          <textarea name="description" className="input min-h-20" defaultValue={product?.description} />
        </label>
        <div className="grid items-end gap-4 sm:grid-cols-3">
          <label>
            <span className="label">Kategorie</span>
            <select name="categoryId" className="input" defaultValue={product?.categoryId ?? defaultCategoryId}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="label">Pálivost</span>
            <select name="spicy" className="input" defaultValue={product?.spicy ?? 0}>
              <option value={0}>Nepálivé</option>
              <option value={1}>🌶</option>
              <option value={2}>🌶🌶</option>
              <option value={3}>🌶🌶🌶</option>
            </select>
          </label>
          <label>
            <span className="label">Pořadí</span>
            <input name="sortOrder" type="number" className="input" defaultValue={product?.sortOrder ?? 0} />
          </label>
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-line bg-surface p-5">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="mr-auto font-semibold">Ceny</h2>
          {PRESETS.map((p) => (
            <button key={p.label} type="button" className="btn-ghost px-3 py-1 text-xs" onClick={() => applyPreset(p.variants)}>
              {p.label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">Jedna cena = nechte název prázdný. Více cen = pojmenujte každou (velikost, varianta…).</p>
        {variants.map((v, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              className="input flex-1"
              placeholder={variants.length > 1 ? "Název varianty" : "(jedna cena)"}
              value={v.name}
              onChange={(e) => updateVariant(i, { name: e.target.value })}
            />
            <div className="relative w-36">
              <input
                className="input pr-10"
                type="number"
                min={0}
                value={v.price}
                onChange={(e) => updateVariant(i, { price: Number(e.target.value) })}
              />
              <span className="absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted">Kč</span>
            </div>
            <button
              type="button"
              className="grid size-10 place-items-center rounded-lg text-muted hover:text-accent disabled:opacity-30"
              onClick={() => setVariants((list) => list.filter((_, j) => j !== i))}
              disabled={variants.length === 1}
              aria-label="Odebrat cenu"
            >
              ✕
            </button>
          </div>
        ))}
        <button
          type="button"
          className="text-sm font-semibold text-accent"
          onClick={() => setVariants((list) => [...list, { id: null, name: "", price: 0 }])}
        >
          + Přidat další cenu
        </button>
      </section>

      <section className="space-y-3 rounded-2xl border border-line bg-surface p-5">
        <h2 className="font-semibold">Obrázek</h2>
        <ImageInput name="image" currentUrl={product?.imageUrl ?? null} />
      </section>

      <section className="space-y-3 rounded-2xl border border-line bg-surface p-5">
        <h2 className="font-semibold">Alergeny</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(ALLERGENS).map(([n, name]) => (
            <label key={n} className="flex items-center gap-2 text-sm">
              <input type="checkbox" name="allergens" value={n} defaultChecked={allergens.has(n)} className="size-4 accent-accent" />
              <span className="w-5 font-semibold text-muted">{n}</span> {name}
            </label>
          ))}
        </div>
      </section>

      <section className="space-y-3 rounded-2xl border border-line bg-surface p-5">
        <Toggle name="isActive" defaultChecked={product?.isActive ?? true} label="Zobrazit v menu" />
        <Toggle name="isAvailable" defaultChecked={product?.isAvailable ?? true} label="Skladem" hint="Vypnuté = zobrazí se jako vyprodáno." />
        <Toggle
          name="isFeatured"
          defaultChecked={product?.isFeatured ?? false}
          label="Doporučit na úvodní stránce"
          hint="Zobrazí se v sekci „Doporučujeme“ na úvodní stránce."
        />
        <Toggle name="ageRestricted" defaultChecked={product?.ageRestricted ?? false} label="Alkohol (prodej od 18 let)" />
      </section>

      <div className="sticky bottom-0 -mx-4 flex flex-wrap items-center gap-3 border-t border-line bg-white/95 px-4 py-4 backdrop-blur">
        <button className="btn-primary px-8" disabled={pending}>
          {pending ? "Ukládám…" : "Uložit a zveřejnit"}
        </button>
        <FormStatus state={state} />
        {product && (
          <button
            type="button"
            className="ml-auto text-sm text-muted hover:text-accent"
            disabled={deleting}
            onClick={() => {
              if (confirm(`Opravdu smazat „${product.name}“? Pokud ho chcete jen dočasně schovat, vypněte „Zobrazit v menu“.`)) {
                startDelete(() => deleteProduct(product.id));
              }
            }}
          >
            Smazat jídlo
          </button>
        )}
      </div>
    </form>
  );
}
