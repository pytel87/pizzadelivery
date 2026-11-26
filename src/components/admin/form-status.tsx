"use client";

import { startTransition } from "react";

import type { ActionState } from "@/app/admin/actions";

export function FormStatus({ state }: { state: ActionState }) {
  if (!state) return null;
  if (state.error) return <p className="text-sm text-accent" role="alert">{state.error}</p>;
  if (state.message) return <p className="text-sm text-ok">{state.message} ✓</p>;
  return null;
}

export function Toggle({
  name,
  defaultChecked,
  label,
  hint,
}: {
  name: string;
  defaultChecked: boolean;
  label: string;
  hint?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-1 size-4 accent-accent" />
      <span>
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}

// Submitting through onSubmit (instead of <form action>) keeps what the admin
// typed when the server returns a validation error; React resets forms after
// an action prop runs.
export function submitWithoutReset(dispatch: (formData: FormData) => void) {
  return (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(() => dispatch(formData));
  };
}

// Number input with a "Kč" suffix inside the field.
export function CurrencyInput({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <div className="relative">
      <input type="number" min={0} {...props} className={`input pr-10 ${className ?? ""}`} />
      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted">Kč</span>
    </div>
  );
}
