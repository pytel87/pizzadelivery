"use client";

import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { FormStatus, submitWithoutReset, Toggle } from "@/components/admin/form-status";
import { ColorPicker } from "@/components/admin/color-picker";
import { MENU_COLORS } from "@/components/menu-ui";
import type { Category } from "@/db/schema";
import { deleteCategory, saveCategory } from "../../actions";

export function CategoryForm({
  category,
  productCount,
  nextSortOrder = 0,
}: {
  category: Category | null;
  productCount: number;
  nextSortOrder?: number;
}) {
  const [state, action, pending] = useActionState(saveCategory, null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();
  const [name, setName] = useState(category?.name ?? "");

  return (
    // New-category form resets after adding; edit forms keep their values.
    <form {...(category ? { onSubmit: submitWithoutReset(action) } : { action })} className="space-y-3 rounded-2xl border border-line bg-surface p-4">
      <input type="hidden" name="id" value={category?.id ?? ""} />
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_2fr_90px]">
        <label>
          <span className="label">Název</span>
          <input name="name" className="input" defaultValue={category?.name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label>
          <span className="label">Popis pod nadpisem (nepovinné)</span>
          <input name="description" className="input" defaultValue={category?.description ?? ""} />
        </label>
        <label>
          <span className="label">Pořadí</span>
          <input name="sortOrder" type="number" className="input" defaultValue={category?.sortOrder ?? nextSortOrder} />
        </label>
      </div>
      <ColorPicker name="color" defaultValue={category?.color ?? MENU_COLORS[0].value} previewTitle={name} />
      <div className="flex flex-wrap items-center gap-4">
        <Toggle name="isActive" defaultChecked={category?.isActive ?? true} label="Zobrazit v menu" />
        {category && (
          <Link href={`/admin/produkty/novy?kategorie=${category.id}`} className="text-sm text-muted hover:text-fg">
            {productCount} jídel · + přidat
          </Link>
        )}
        <div className="ml-auto flex items-center gap-3">
          <FormStatus state={state} />
          {deleteError && <p className="text-sm text-accent">{deleteError}</p>}
          {category && (
            <button
              type="button"
              className="text-sm text-muted hover:text-accent"
              disabled={deleting}
              onClick={() => {
                if (!confirm(`Smazat kategorii „${category.name}“?`)) return;
                startDelete(async () => {
                  const result = await deleteCategory(category.id);
                  setDeleteError(result?.error ?? null);
                });
              }}
            >
              Smazat
            </button>
          )}
          <button className="btn-primary" disabled={pending}>
            {category ? "Uložit" : "Přidat"}
          </button>
        </div>
      </div>
    </form>
  );
}
