"use client";

import { useEffect, useState } from "react";
import {
  describeNextOpening,
  getOrderingStatus,
  type OrderingStatus,
  type SpecialDayHours,
  type WeeklyHours,
} from "@/lib/hours";
import { useHydrated } from "@/lib/cart-store";

export type HoursProps = {
  hours: WeeklyHours[];
  specialDays: SpecialDayHours[];
  orderingEnabled: boolean;
  pauseMessage: string;
};

// Re-evaluates every minute so a page left open flips to "closed" on time.
export function useOrderingStatus(props: HoursProps): OrderingStatus | null {
  const hydrated = useHydrated();
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 60_000);
    return () => clearInterval(id);
  }, []);
  if (!hydrated) return null;
  void tick;
  return getOrderingStatus(props);
}

export function statusText(status: OrderingStatus) {
  switch (status.state) {
    case "open":
      return `Přijímáme objednávky do ${status.today.lastOrderAt}`;
    case "preorder":
      return `Otevíráme v ${status.today.opensAt} – můžete objednat předem`;
    case "paused":
      return status.message;
    case "closed":
      return [status.note, describeNextOpening(status.next)].filter(Boolean).join(" · ");
  }
}

export function OpenStatus(props: HoursProps & { className?: string; onPhoto?: boolean }) {
  const status = useOrderingStatus(props);
  if (!status) {
    return <span className={`inline-block h-8 w-56 animate-pulse rounded-full bg-surface-2/60 ${props.className ?? ""}`} />;
  }
  const open = status.state === "open";
  const soon = status.state === "preorder";
  const dot = open ? "animate-pulse bg-ok" : soon ? "bg-menu-orange" : "bg-muted";
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium ${
        props.onPhoto ? "bg-white text-fg shadow" : `border ${open ? "border-ok/40 text-ok" : soon ? "border-warn/40 text-warn" : "border-line text-muted"}`
      } ${props.className ?? ""}`}
    >
      <span className={`size-2.5 shrink-0 rounded-full ${dot}`} />
      {statusText(status)}
    </span>
  );
}
