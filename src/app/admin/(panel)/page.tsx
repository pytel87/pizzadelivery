import { connection } from "next/server";
import { getDashboardOrders } from "@/lib/admin-orders";
import { getSiteData } from "@/lib/site-data";
import { OrdersBoard } from "./orders-board";

// Admin screens show live data and are never prerendered.
export const instant = false;

export default async function OrdersPage() {
  await connection();
  const [orders, { settings }] = await Promise.all([getDashboardOrders(), getSiteData()]);
  return (
    <OrdersBoard
      initialOrders={orders}
      orderingEnabled={settings.orderingEnabled}
      pauseMessage={settings.pauseMessage}
      defaultEta={settings.defaultEtaMinutes}
    />
  );
}
