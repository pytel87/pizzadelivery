"use client";

import { useState, useTransition } from "react";
import type { DashboardOrder } from "@/lib/admin-orders";
import { formatPrice, formatTime, telHref } from "@/lib/format";
import { acceptOrder, cancelOrder, completeOrder, reopenOrder } from "../actions";

const ETA_OPTIONS = [20, 30, 45, 60, 75, 90];

export function OrderCard({
  order,
  defaultEta,
  onChange,
}: {
  order: DashboardOrder;
  defaultEta: number;
  onChange: () => void;
}) {
  const [pending, startTransition] = useTransition();
  const [eta, setEta] = useState(defaultEta);
  const created = new Date(order.createdAt);
  const readyAt =
    order.acceptedAt && order.etaMinutes ? new Date(new Date(order.acceptedAt).getTime() + order.etaMinutes * 60_000) : null;

  function run(fn: () => Promise<void>) {
    startTransition(async () => {
      await fn();
      onChange();
    });
  }

  const tone = {
    new: "border-warn bg-warn/5",
    accepted: "border-ok/50",
    completed: "border-line opacity-70",
    cancelled: "border-line opacity-50",
  }[order.status];

  return (
    <article className={`rounded-2xl border-2 bg-surface p-4 ${tone} ${pending ? "opacity-50" : ""}`}>
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="display text-3xl leading-none">#{order.id}</p>
          <p className="mt-1 text-xs text-muted">přijato {formatTime(created)}</p>
        </div>
        <div className="text-right">
          <p className={`text-sm font-bold ${order.method === "delivery" ? "text-accent" : "text-ok"}`}>
            {order.method === "delivery" ? "ROZVOZ" : "ODBĚR"}
          </p>
          <p className="text-sm font-semibold">
            {order.requestedTime ? `NA ${order.requestedTime}` : "Co nejdříve"}
          </p>
          {readyAt && !order.requestedTime && order.status === "accepted" && (
            <p className="text-xs text-muted">hotovo do {formatTime(readyAt)}</p>
          )}
        </div>
      </header>

      <div className="mt-3 space-y-0.5 text-sm">
        <p className="font-semibold">{order.customerName}</p>
        <p>
          <a href={telHref(order.phone)} className="text-accent underline">
            {order.phone}
          </a>
        </p>
        {order.method === "delivery" && (
          <p>
            {order.street}, <strong>{order.area}</strong>
          </p>
        )}
        {order.email && <p className="text-muted">{order.email}</p>}
      </div>

      <ul className="mt-3 space-y-1 border-t border-line pt-3 text-sm">
        {order.items.map((item) => (
          <li key={item.id} className="flex justify-between gap-2">
            <span>
              <strong>{item.quantity}×</strong> {item.name}
              {item.variant && <span className="text-muted"> · {item.variant}</span>}
            </span>
            <span className="whitespace-nowrap text-muted">{formatPrice(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>
      {order.note && <p className="mt-3 rounded-lg bg-warn/10 p-2 text-sm text-warn">📝 {order.note}</p>}
      <p className="mt-3 flex justify-between border-t border-line pt-2 font-bold">
        <span>Celkem</span>
        <span>{formatPrice(order.total)}</span>
      </p>
      {order.cancelReason && <p className="mt-2 text-sm text-muted">Důvod zrušení: {order.cancelReason}</p>}

      <footer className="mt-4 space-y-2">
        {order.status === "new" && (
          <>
            {!order.requestedTime && (
              <div className="flex flex-wrap gap-1">
                {ETA_OPTIONS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setEta(m)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${eta === m ? "bg-fg text-bg" : "border border-line text-muted"}`}
                  >
                    {m} min
                  </button>
                ))}
              </div>
            )}
            <div className="flex gap-2">
              <button className="btn flex-1 bg-ok py-3 text-white hover:brightness-110" disabled={pending} onClick={() => run(() => acceptOrder(order.id, eta))}>
                Přijmout{!order.requestedTime && ` (${eta} min)`}
              </button>
              <button
                className="btn-ghost"
                disabled={pending}
                onClick={() => {
                  const reason = prompt("Důvod odmítnutí (zobrazí se zákazníkovi):", "Omlouváme se, objednávku teď nestihneme připravit.");
                  if (reason !== null) run(() => cancelOrder(order.id, reason));
                }}
              >
                Odmítnout
              </button>
            </div>
          </>
        )}
        {order.status === "accepted" && (
          <div className="flex gap-2">
            <button className="btn-primary flex-1" disabled={pending} onClick={() => run(() => completeOrder(order.id))}>
              Vyřízeno
            </button>
            <button
              className="btn-ghost"
              disabled={pending}
              onClick={() => {
                const reason = prompt("Důvod zrušení:", "");
                if (reason !== null) run(() => cancelOrder(order.id, reason));
              }}
            >
              Zrušit
            </button>
          </div>
        )}
        {(order.status === "completed" || order.status === "cancelled") && (
          <button className="text-xs text-muted underline" disabled={pending} onClick={() => run(() => reopenOrder(order.id))}>
            Vrátit mezi rozpracované
          </button>
        )}
      </footer>
    </article>
  );
}
