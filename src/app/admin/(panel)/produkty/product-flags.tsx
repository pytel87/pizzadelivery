"use client";

import { useOptimistic, useTransition } from "react";
import { setProductFlag } from "../../actions";

type Flag = "isActive" | "isAvailable" | "isFeatured";
type Flags = Record<Flag, boolean>;

export function ProductFlags(props: { id: number } & Flags) {
  const [, startTransition] = useTransition();
  const [flags, setFlags] = useOptimistic<Flags, Partial<Flags>>(
    { isActive: props.isActive, isAvailable: props.isAvailable, isFeatured: props.isFeatured },
    (current, patch) => ({ ...current, ...patch }),
  );

  function toggle(flag: Flag) {
    const value = !flags[flag];
    startTransition(async () => {
      setFlags({ [flag]: value });
      await setProductFlag(props.id, flag, value);
    });
  }

  return (
    <div className="flex gap-2 text-xs">
      <Pill on={flags.isAvailable} onClick={() => toggle("isAvailable")} onLabel="Skladem" offLabel="Vyprodáno" />
      <Pill on={flags.isActive} onClick={() => toggle("isActive")} onLabel="Zobrazeno" offLabel="Skryto" />
      <Pill
        on={flags.isFeatured}
        onClick={() => toggle("isFeatured")}
        onLabel="★ Úvodní"
        offLabel="☆ Úvodní"
        title="Doporučit na úvodní stránce"
        neutralOff
      />
    </div>
  );
}

function Pill(props: {
  on: boolean;
  onClick: () => void;
  onLabel: string;
  offLabel: string;
  title?: string;
  // For opt-in flags where "off" is the normal state.
  neutralOff?: boolean;
}) {
  const { on, onClick, onLabel, offLabel } = props;
  const off = props.neutralOff ? "bg-surface-2 text-muted" : "bg-accent/15 text-accent";
  return (
    <button
      type="button"
      onClick={onClick}
      title={props.title}
      aria-pressed={on}
      className={`rounded-full px-3 py-1.5 font-semibold transition-colors ${on ? "bg-ok/15 text-ok" : off}`}
    >
      {on ? onLabel : offLabel}
    </button>
  );
}
