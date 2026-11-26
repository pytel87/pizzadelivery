"use client";

import { useActionState, useTransition } from "react";
import { CurrencyInput, FormStatus, submitWithoutReset } from "@/components/admin/form-status";
import type { DeliveryArea } from "@/db/schema";
import { deleteArea, saveArea } from "../../actions";

export function AreaRow({ area }: { area: DeliveryArea }) {
  const [state, action, pending] = useActionState(saveArea, null);
  const [deleting, startDelete] = useTransition();
  return (
    <form
      onSubmit={submitWithoutReset(action)}
      className="grid grid-cols-[1fr_120px_120px_72px] items-center gap-2 border-b border-line/50 px-3 py-2 last:border-0"
    >
      <input type="hidden" name="id" value={area.id} />
      <input type="hidden" name="sortOrder" value={area.sortOrder} />
      <div>
        <input name="name" className="input py-1.5" defaultValue={area.name} required />
        <FormStatus state={state} />
      </div>
      <CurrencyInput name="minOrder" className="py-1.5" defaultValue={area.minOrder} aria-label="Minimální objednávka" />
      <CurrencyInput name="fee" className="py-1.5" defaultValue={area.fee} aria-label="Doprava" />
      <div className="flex gap-1">
        <button className="rounded-lg px-2 py-1 text-sm text-ok hover:bg-surface-2" disabled={pending} title="Uložit">
          ✓
        </button>
        <button
          type="button"
          className="rounded-lg px-2 py-1 text-sm text-muted hover:bg-surface-2 hover:text-accent"
          disabled={deleting}
          title="Smazat"
          onClick={() => confirm(`Odebrat ${area.name}?`) && startDelete(() => deleteArea(area.id))}
        >
          ✕
        </button>
      </div>
    </form>
  );
}

export function NewAreaForm({ nextSortOrder }: { nextSortOrder: number }) {
  const [state, action, pending] = useActionState(saveArea, null);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-dashed border-line p-4">
      <p className="font-semibold">Přidat obec</p>
      <input type="hidden" name="sortOrder" value={nextSortOrder} />
      <div className="grid items-end gap-3 sm:grid-cols-[1fr_160px_160px]">
        <label>
          <span className="label">Obec</span>
          <input name="name" className="input" required />
        </label>
        <label>
          <span className="label">Min. objednávka</span>
          <CurrencyInput name="minOrder" defaultValue={0} />
        </label>
        <label>
          <span className="label">Doprava</span>
          <CurrencyInput name="fee" defaultValue={0} />
        </label>
      </div>
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending}>
          Přidat
        </button>
        <FormStatus state={state} />
      </div>
    </form>
  );
}
