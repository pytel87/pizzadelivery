import { asc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { formatPrice, formatTime, telHref } from "@/lib/format";
import { getSiteData } from "@/lib/site-data";
import { AutoRefresh } from "./auto-refresh";

export const metadata: Metadata = { title: "Stav objednávky", robots: { index: false } };

export default function OrderPage({ params }: PageProps<"/objednavka/[id]">) {
  return (
    <div className="mx-auto max-w-2xl px-4 pt-10">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface" />}>
        <OrderDetails params={params} />
      </Suspense>
    </div>
  );
}

async function OrderDetails({ params }: Pick<PageProps<"/objednavka/[id]">, "params">) {
  const { id } = await params;
  if (!/^[a-z0-9]{8,32}$/.test(id)) notFound();
  const [order] = await db.select().from(orders).where(eq(orders.publicId, id));
  if (!order) notFound();
  const [items, { settings }] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(asc(orderItems.id)),
    getSiteData(),
  ]);

  const readyAt =
    order.acceptedAt && order.etaMinutes ? new Date(order.acceptedAt.getTime() + order.etaMinutes * 60_000) : null;
  const delivery = order.method === "delivery";

  const headline = {
    new: { title: "Objednávka odeslána", text: "Čekáme, až ji v kuchyni potvrdí. Stránka se sama obnoví.", tone: "text-warn" },
    accepted: {
      title: "Objednávka přijata",
      text: order.requestedTime
        ? `${delivery ? "Doručíme" : "Připravíme"} na ${order.requestedTime}.`
        : readyAt
          ? `${delivery ? "Doručíme" : "Bude připraveno"} přibližně v ${formatTime(readyAt)}.`
          : "Už na ní pracujeme.",
      tone: "text-ok",
    },
    completed: { title: "Hotovo", text: "Dobrou chuť! Děkujeme za objednávku.", tone: "text-ok" },
    cancelled: {
      title: "Objednávka zrušena",
      text: order.cancelReason || "Objednávku jsme bohužel nemohli přijmout. Pro více informací nám zavolejte.",
      tone: "text-accent",
    },
  }[order.status];

  return (
    <div className="space-y-6">
      {(order.status === "new" || order.status === "accepted") && <AutoRefresh seconds={15} />}
      <div className="rounded-2xl border border-line bg-surface p-6 text-center sm:p-8">
        <p className="text-sm text-muted">Objednávka č. {order.id}</p>
        <h1 className={`display mt-2 text-5xl ${headline.tone}`}>{headline.title}</h1>
        <p className="mt-3 text-lg">{headline.text}</p>
        <p className="mt-4 text-sm text-muted">
          Máte dotaz nebo změnu? Volejte{" "}
          <a href={telHref(settings.phone)} className="font-semibold text-fg underline">
            {settings.phone}
          </a>
        </p>
      </div>

      <div className="rounded-2xl border border-line bg-surface p-6">
        <ul className="divide-y divide-line">
          {items.map((item) => (
            <li key={item.id} className="flex justify-between gap-4 py-2">
              <span>
                {item.quantity}× {item.productName}
                {item.variantName && <span className="text-muted"> ({item.variantName})</span>}
              </span>
              <span className="whitespace-nowrap">{formatPrice(item.unitPrice * item.quantity)}</span>
            </li>
          ))}
        </ul>
        {order.deliveryFee > 0 && (
          <p className="flex justify-between border-t border-line pt-2 text-sm text-muted">
            <span>Doprava</span>
            <span>{formatPrice(order.deliveryFee)}</span>
          </p>
        )}
        <p className="mt-2 flex justify-between border-t border-line pt-3 text-lg font-bold">
          <span>Celkem k úhradě</span>
          <span>{formatPrice(order.total)}</span>
        </p>
        <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted">{delivery ? "Rozvoz na adresu" : "Osobní odběr"}</dt>
            <dd>{delivery ? `${order.street}, ${order.area}` : settings.address}</dd>
          </div>
          <div>
            <dt className="text-muted">Čas</dt>
            <dd>{order.requestedTime ? `Na ${order.requestedTime}` : "Co nejdříve"}</dd>
          </div>
          {order.note && (
            <div className="sm:col-span-2">
              <dt className="text-muted">Poznámka</dt>
              <dd>{order.note}</dd>
            </div>
          )}
        </dl>
      </div>
      <p className="text-center">
        <Link href="/objednej-si" className="text-sm font-semibold text-accent hover:underline">
          Objednat další jídlo
        </Link>
      </p>
    </div>
  );
}
