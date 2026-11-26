"use client";

import { useActionState, useState, useTransition } from "react";
import { FormStatus, submitWithoutReset } from "@/components/admin/form-status";
import type { OpeningHours, SpecialDay } from "@/db/schema";
import { formatDateCz, WEEKDAYS } from "@/lib/format";
import { deleteSpecialDay, saveOpeningHours, saveSpecialDay } from "../../actions";

export function HoursForm({ hours }: { hours: OpeningHours[] }) {
  const [state, action, pending] = useActionState(saveOpeningHours, null);
  return (
    <form onSubmit={submitWithoutReset(action)} className="space-y-4 rounded-2xl border border-line bg-surface p-4">
      <div className="hidden grid-cols-[120px_90px_1fr_1fr_1fr] gap-3 text-xs text-muted sm:grid">
        <span>Den</span>
        <span>Otevřeno</span>
        <span>Od</span>
        <span>Do</span>
        <span>Poslední objednávka</span>
      </div>
      {WEEKDAYS.map((day, i) => {
        const weekday = i + 1;
        const h = hours.find((x) => x.weekday === weekday);
        return (
          <div key={weekday} className="grid grid-cols-2 items-center gap-3 border-b border-line/50 pb-3 sm:grid-cols-[120px_90px_1fr_1fr_1fr] sm:border-0 sm:pb-0">
            <span className="font-semibold">{day}</span>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" name={`isOpen-${weekday}`} defaultChecked={h?.isOpen ?? true} className="size-4 accent-accent" />
              <span className="sm:hidden">Otevřeno</span>
            </label>
            <TimeInput name={`opensAt-${weekday}`} value={h?.opensAt ?? "10:00"} label="Od" />
            <TimeInput name={`closesAt-${weekday}`} value={h?.closesAt ?? "21:00"} label="Do" />
            <TimeInput name={`lastOrderAt-${weekday}`} value={h?.lastOrderAt ?? "20:30"} label="Poslední objednávka" />
          </div>
        );
      })}
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending}>
          Uložit otevírací dobu
        </button>
        <FormStatus state={state} />
      </div>
    </form>
  );
}

function TimeInput({ name, value, label }: { name: string; value: string; label: string }) {
  return (
    <label>
      <span className="label sm:hidden">{label}</span>
      <input type="time" name={name} defaultValue={value} step={300} className="input" required />
    </label>
  );
}

export function SpecialDayList({ days }: { days: SpecialDay[] }) {
  const [pending, startTransition] = useTransition();
  if (days.length === 0) return <p className="text-sm text-muted">Žádné naplánované výjimky.</p>;
  return (
    <ul className="divide-y divide-line rounded-2xl border border-line bg-surface">
      {days.map((d) => (
        <li key={d.date} className="flex flex-wrap items-center gap-3 p-3">
          <span className="w-28 font-semibold">{formatDateCz(d.date)}</span>
          <span className={d.isOpen ? "text-ok" : "text-accent"}>
            {d.isOpen ? `${d.opensAt} – ${d.closesAt}` : "Zavřeno"}
          </span>
          {d.note && <span className="text-sm text-muted">{d.note}</span>}
          <button
            type="button"
            className="ml-auto text-sm text-muted hover:text-accent"
            disabled={pending}
            onClick={() => startTransition(() => deleteSpecialDay(d.date))}
          >
            Smazat
          </button>
        </li>
      ))}
    </ul>
  );
}

export function SpecialDayForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState(saveSpecialDay, null);
  const [isOpen, setIsOpen] = useState(false);
  return (
    <form action={action} className="space-y-3 rounded-2xl border border-dashed border-line p-4">
      <p className="font-semibold">Přidat výjimku</p>
      <div className="grid items-end gap-3 sm:grid-cols-[160px_1fr]">
        <label>
          <span className="label">Datum</span>
          <input type="date" name="date" min={today} className="input" required />
        </label>
        <label>
          <span className="label">Poznámka pro zákazníky</span>
          <input name="note" className="input" placeholder="např. Štědrý den, dovolená…" />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="isOpen" checked={isOpen} onChange={(e) => setIsOpen(e.target.checked)} className="size-4 accent-accent" />
        Otevřeno se zkrácenou / jinou dobou
      </label>
      {isOpen && (
        <div className="grid items-end gap-3 sm:grid-cols-3">
          <label>
            <span className="label">Od</span>
            <input type="time" name="opensAt" className="input" required />
          </label>
          <label>
            <span className="label">Do</span>
            <input type="time" name="closesAt" className="input" required />
          </label>
          <label>
            <span className="label">Poslední objednávka</span>
            <input type="time" name="lastOrderAt" className="input" />
          </label>
        </div>
      )}
      <div className="flex items-center gap-3">
        <button className="btn-primary" disabled={pending}>
          Přidat
        </button>
        <FormStatus state={state} />
      </div>
    </form>
  );
}
