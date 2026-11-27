"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useTransition } from "react";
import type { DashboardOrder } from "@/lib/admin-orders";
import { formatPrice, plural } from "@/lib/format";
import { setOrderingEnabled } from "../actions";
import { OrderCard } from "./order-card";

const POLL_MS = 8000;

export function OrdersBoard(props: {
  initialOrders: DashboardOrder[];
  orderingEnabled: boolean;
  pauseMessage: string;
}) {
  const router = useRouter();
  const [orders, setOrders] = useState(props.initialOrders);
  const [connected, setConnected] = useState(true);
  const [enabled, setEnabled] = useState(props.orderingEnabled);
  const [pending, startTransition] = useTransition();
  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const data: { orders: DashboardOrder[] } = await res.json();
      setOrders(data.orders);
      setConnected(true);
    } catch {
      setConnected(false);
    }
  }, [router]);

  useEffect(() => {
    const id = setInterval(refresh, POLL_MS);
    return () => clearInterval(id);
  }, [refresh]);

  // Waiting orders show in the browser tab title, e.g. "(2) Nové objednávky".
  const waiting = orders.filter((o) => o.status === "new").length;
  useEffect(() => {
    document.title = waiting ? `(${waiting}) Nové objednávky` : "Objednávky";
  }, [waiting]);

  function toggleOrdering() {
    const next = !enabled;
    let message: string | undefined;
    if (!next) {
      const input = prompt(
        "Zpráva pro zákazníky (proč teď nepřijímáte objednávky):",
        props.pauseMessage || "Máme plno, objednávky dočasně nepřijímáme. Zkuste to prosím později.",
      );
      if (input === null) return;
      message = input;
    }
    startTransition(async () => {
      await setOrderingEnabled(next, message);
      setEnabled(next);
    });
  }

  const isAccepted = (o: DashboardOrder) => o.status === "accepted" || o.status === "completed";
  const columns = [
    { key: "new", title: "Nové", items: orders.filter((o) => o.status === "new").reverse() },
    { key: "today", title: "Dnes přijaté", items: orders.filter((o) => o.status !== "new") },
  ];
  const accepted = orders.filter(isAccepted);
  const todayRevenue = accepted.reduce((s, o) => s + o.total, 0);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="display mr-auto text-5xl">Objednávky</h1>
        <span className={`flex items-center gap-2 text-sm ${connected ? "text-muted" : "text-accent"}`}>
          <span className={`size-2 rounded-full ${connected ? "animate-pulse bg-ok" : "bg-accent"}`} />
          {connected ? "Živě" : "Bez spojení – zkouším znovu"}
        </span>
        <button
          onClick={toggleOrdering}
          disabled={pending}
          className={`btn ${enabled ? "border border-ok text-ok" : "bg-accent text-accent-fg"}`}
        >
          {enabled ? "Příjem objednávek: ZAPNUTO" : "Příjem objednávek: POZASTAVENO"}
        </button>
      </div>

      {/* New orders (need a decision) on top, today's handled orders below. */}
      {columns.map((col) => (
        <section key={col.key} className="min-w-0 space-y-2">
          <h2 className="flex items-baseline gap-2 text-sm font-semibold text-muted uppercase">
            {col.title} <span className="text-fg">{col.items.length}</span>
          </h2>
          {col.items.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">
              {col.key === "new" ? "Žádné nové objednávky" : "Zatím nic"}
            </p>
          ) : (
            <div className={col.key === "new" ? "grid grid-cols-1 gap-3 md:grid-cols-2" : "space-y-1.5"}>
              {col.items.map((order) => (
                <OrderCard key={order.id} order={order} onChange={refresh} />
              ))}
            </div>
          )}
        </section>
      ))}
      <p className="text-sm text-muted">
        Dnes přijato {plural(accepted.length, "objednávka", "objednávky", "objednávek")} za {formatPrice(todayRevenue)}.
      </p>
    </div>
  );
}
