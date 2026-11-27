"use client";

import { useTransition } from "react";
import type { DashboardOrder } from "@/lib/admin-orders";
import { formatPrice, formatTime, telHref } from "@/lib/format";
import { acceptOrder, declineOrder } from "../actions";
import { OrderActions } from "./order-actions";

// Flow: new -> accepted or declined; both are final. Declining e-mails the customer the reason.
// New orders are shown in full (they need a decision); handled ones collapse to one row.
export function OrderCard({ order, onChange }: { order: DashboardOrder; onChange: () => void }) {
  const [pending, startTransition] = useTransition();

  function run(fn: () => Promise<void>) {
    startTransition(async () => {
      await fn();
      onChange();
    });
  }

  if (order.status === "new") {
    return (
      <article className={`flex flex-col rounded-xl border-2 border-warn bg-warn/5 p-3 ${pending ? "opacity-50" : ""}`}>
        <OrderHeader order={order} />
        <OrderDetails order={order} />
        {/* mt-auto keeps the buttons at the bottom when cards side by side differ in height. */}
        <div className="mt-auto flex gap-2 pt-3">
          <button
            className="btn flex-1 bg-ok py-2.5 text-white hover:brightness-110"
            disabled={pending}
            onClick={() => run(() => acceptOrder(order.id))}
          >
            Přijmout
          </button>
          <button
            className="btn-ghost py-2.5"
            disabled={pending}
            onClick={() => {
              const reason = prompt(
                "Důvod odmítnutí – pošleme ho zákazníkovi e-mailem:",
                "Omlouváme se, objednávku teď nestihneme připravit.",
              );
              if (reason !== null) run(() => declineOrder(order.id, reason));
            }}
          >
            Odmítnout
          </button>
        </div>
      </article>
    );
  }

  const declined = order.status === "cancelled";
  return (
    <details className={`group rounded-xl border bg-surface ${declined ? "border-line opacity-60" : "border-ok/40"}`}>
      <summary className="flex cursor-pointer list-none items-center gap-3 px-3 py-2 text-sm [&::-webkit-details-marker]:hidden">
        <span className="w-10 shrink-0 font-semibold tabular-nums">#{order.id}</span>
        <span className="hidden w-11 shrink-0 text-muted tabular-nums sm:inline">{formatTime(new Date(order.createdAt))}</span>
        <span className="min-w-0 flex-1 truncate">
          <span className="font-semibold">{order.customerName}</span>
          <span className="text-muted"> · {order.method === "delivery" ? order.area : "odběr"}</span>
        </span>
        {/* Fixed-width status and price columns keep every row aligned. */}
        {/* Phones get a one-character status so the name keeps its room. */}
        <span
          className={`w-4 shrink-0 text-center sm:hidden ${declined ? "text-accent" : "text-ok"}`}
          title={declined ? (order.acceptedAt ? "Zrušeno" : "Odmítnuto") : "Přijato"}
        >
          {declined ? "✕" : "✓"}
        </span>
        <span className="hidden w-24 shrink-0 justify-end sm:flex">
          {declined ? (
            <span className="text-accent">{order.acceptedAt ? "Zrušeno" : "Odmítnuto"}</span>
          ) : (
            <span className="text-ok tabular-nums">✓ {order.acceptedAt ? formatTime(new Date(order.acceptedAt)) : ""}</span>
          )}
        </span>
        <span className="w-20 shrink-0 text-right font-semibold tabular-nums">{formatPrice(order.total)}</span>
        <span aria-hidden className="shrink-0 text-muted transition-transform group-open:rotate-90">
          ›
        </span>
      </summary>
      <div className="border-t border-line px-3 pt-2 pb-3 text-sm">
        {/* Number, time, name and total are already in the row above. */}
        <OrderDetails order={order} compact />
        {declined && order.cancelReason && <p className="mt-2 text-muted">Důvod: {order.cancelReason}</p>}
        <div className="mt-3 border-t border-line pt-2">
          <OrderActions id={order.id} status={order.status} onDone={onChange} />
        </div>
      </div>
    </details>
  );
}

// Typography: one size (text-sm), semibold only for number, name and total,
// grey for secondary details; colour is reserved for status.
const methodLabel = (o: DashboardOrder) => (o.method === "delivery" ? "Rozvoz" : "Osobní odběr");

function When({ order }: { order: DashboardOrder }) {
  // A pre-ordered time matters to the kitchen, so it is the one emphasised detail.
  return order.requestedTime ? <span className="font-semibold">na {order.requestedTime}</span> : <>co nejdříve</>;
}

function OrderHeader({ order }: { order: DashboardOrder }) {
  return (
    <header className="flex items-baseline gap-2 text-sm">
      <span className="font-semibold tabular-nums">#{order.id}</span>
      <span className="text-muted tabular-nums">{formatTime(new Date(order.createdAt))}</span>
      <span className="min-w-0 flex-1 truncate">
        {methodLabel(order)} · <When order={order} />
      </span>
      <span className="font-semibold tabular-nums">{formatPrice(order.total)}</span>
    </header>
  );
}

function OrderDetails({ order, compact = false }: { order: DashboardOrder; compact?: boolean }) {
  return (
    <div className="text-sm leading-relaxed">
      <div className={compact ? "" : "mt-2"}>
        <p>
          {compact ? (
            <>
              {methodLabel(order)} · <When order={order} />
            </>
          ) : (
            <span className="font-semibold">{order.customerName}</span>
          )}
          {" · "}
          <a href={telHref(order.phone)} className="underline decoration-line underline-offset-2 hover:decoration-fg">
            {order.phone}
          </a>
        </p>
        {order.method === "delivery" && (
          <p>
            {order.street}, {order.area}
          </p>
        )}
        {order.email && <p className="text-muted">{order.email}</p>}
      </div>
      <ul className="mt-2 border-t border-line pt-2">
        {order.items.map((item) => (
          <li key={item.id} className="flex gap-2">
            <span className="w-7 shrink-0 text-muted tabular-nums">{item.quantity}×</span>
            <span className="min-w-0 flex-1">
              {item.name}
              {item.variant && <span className="text-muted"> · {item.variant}</span>}
            </span>
            <span className="whitespace-nowrap text-muted tabular-nums">{formatPrice(item.price * item.quantity)}</span>
          </li>
        ))}
      </ul>
      {order.note && <p className="mt-2 rounded-md bg-warn/10 px-2 py-1">Poznámka: {order.note}</p>}
    </div>
  );
}
