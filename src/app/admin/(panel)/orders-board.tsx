"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import type { DashboardOrder } from "@/lib/admin-orders";
import { formatPrice } from "@/lib/format";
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
  const [soundOn, setSoundOn] = useState(false);
  const [enabled, setEnabled] = useState(props.orderingEnabled);
  const [pending, startTransition] = useTransition();
  const seen = useRef(new Set(props.initialOrders.map((o) => o.id)));
  const audio = useRef<AudioContext | null>(null);

  const beep = useCallback(() => {
    const ctx = audio.current;
    if (!ctx) return;
    // Three short rising tones, loud enough for a kitchen.
    [0, 0.25, 0.5].forEach((offset, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 660 + i * 220;
      gain.gain.setValueAtTime(0.4, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.22);
    });
  }, []);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/admin/login");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const data: { orders: DashboardOrder[] } = await res.json();
      const fresh = data.orders.filter((o) => o.status === "new" && !seen.current.has(o.id));
      for (const o of data.orders) seen.current.add(o.id);
      if (fresh.length) {
        beep();
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification(`Nová objednávka #${fresh[0].id}`, {
            body: `${fresh[0].customerName} · ${formatPrice(fresh[0].total)}`,
          });
        }
      }
      setOrders(data.orders);
      setConnected(true);
    } catch {
      setConnected(false);
    }
  }, [beep, router]);

  useEffect(() => {
    const id = setInterval(refresh, POLL_MS);
    return () => clearInterval(id);
  }, [refresh]);

  // Keep beeping while something waits for confirmation.
  const waiting = orders.filter((o) => o.status === "new").length;
  useEffect(() => {
    document.title = waiting ? `(${waiting}) Nové objednávky` : "Objednávky";
    if (!waiting || !soundOn) return;
    const id = setInterval(beep, 30_000);
    return () => clearInterval(id);
  }, [waiting, soundOn, beep]);

  function enableSound() {
    audio.current ??= new AudioContext();
    void audio.current.resume();
    setSoundOn(true);
    beep();
    if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission();
  }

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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="display mr-auto text-5xl">Objednávky</h1>
        <span className={`flex items-center gap-2 text-sm ${connected ? "text-muted" : "text-accent"}`}>
          <span className={`size-2 rounded-full ${connected ? "animate-pulse bg-ok" : "bg-accent"}`} />
          {connected ? "Živě" : "Bez spojení – zkouším znovu"}
        </span>
        {!soundOn ? (
          <button className="btn bg-menu-orange text-fg hover:brightness-105" onClick={enableSound}>
            🔔 Zapnout zvuk
          </button>
        ) : (
          <span className="text-sm text-ok">🔔 Zvuk zapnutý</span>
        )}
        <button
          onClick={toggleOrdering}
          disabled={pending}
          className={`btn ${enabled ? "border border-ok text-ok" : "bg-accent text-accent-fg"}`}
        >
          {enabled ? "Příjem objednávek: ZAPNUTO" : "Příjem objednávek: POZASTAVENO"}
        </button>
      </div>
      {!soundOn && (
        <p className="rounded-xl bg-warn/10 p-3 text-sm text-warn">
          Prohlížeč smí přehrát zvuk až po kliknutí. Po otevření stránky klikněte na „Zapnout zvuk“, aby vás nové
          objednávky upozornily.
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {columns.map((col) => (
          <section key={col.key} className={`min-w-0 ${col.key === "new" ? "space-y-3" : "space-y-1.5"}`}>
            <h2 className="flex items-baseline justify-between text-sm font-semibold text-muted uppercase">
              {col.title} <span className="text-fg">{col.items.length}</span>
            </h2>
            {col.items.length === 0 && (
              <p className="rounded-xl border border-dashed border-line p-4 text-center text-sm text-muted">Nic tu není</p>
            )}
            {col.items.map((order) => (
              <OrderCard key={order.id} order={order} onChange={refresh} />
            ))}
          </section>
        ))}
      </div>
      <p className="text-sm text-muted">
        Dnes přijato {accepted.length} objednávek za {formatPrice(todayRevenue)}.
      </p>
    </div>
  );
}
