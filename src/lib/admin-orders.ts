import "server-only";
import { asc, desc, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";

const startOfTodayPrague = sql`(date_trunc('day', now() at time zone 'Europe/Prague') at time zone 'Europe/Prague')`;

// Open orders (whenever they were placed) plus everything from today.
export async function getDashboardOrders() {
  const rows = await db
    .select()
    .from(orders)
    .where(or(inArray(orders.status, ["new", "accepted"]), sql`${orders.createdAt} >= ${startOfTodayPrague}`))
    .orderBy(desc(orders.createdAt))
    .limit(200);
  return withItems(rows);
}

export async function getOrderHistory(date: string) {
  const rows = await db
    .select()
    .from(orders)
    .where(
      sql`${orders.createdAt} >= (${date}::date at time zone 'Europe/Prague') and ${orders.createdAt} < ((${date}::date + 1) at time zone 'Europe/Prague')`,
    )
    .orderBy(desc(orders.createdAt));
  return withItems(rows);
}

async function withItems(rows: (typeof orders.$inferSelect)[]) {
  if (rows.length === 0) return [];
  const items = await db
    .select()
    .from(orderItems)
    .where(
      inArray(
        orderItems.orderId,
        rows.map((r) => r.id),
      ),
    )
    .orderBy(asc(orderItems.id));
  return rows.map((o) => ({
    ...o,
    createdAt: o.createdAt.toISOString(),
    acceptedAt: o.acceptedAt?.toISOString() ?? null,
    completedAt: o.completedAt?.toISOString() ?? null,
    items: items
      .filter((i) => i.orderId === o.id)
      .map((i) => ({ id: i.id, name: i.productName, variant: i.variantName, price: i.unitPrice, quantity: i.quantity })),
  }));
}

export type DashboardOrder = Awaited<ReturnType<typeof getDashboardOrders>>[number];
