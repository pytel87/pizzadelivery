import type { Metadata } from "next";
import { getSiteData } from "@/lib/site-data";
import { Checkout } from "./checkout";

export const metadata: Metadata = { title: "Košík a objednávka", robots: { index: false } };

export default async function CartPage() {
  const { settings, areas, hours, specialDays } = await getSiteData();
  return (
    <div className="mx-auto max-w-6xl px-4">
      <h1 className="display pt-10 pb-6 text-6xl sm:text-7xl">Košík</h1>
      <Checkout
        areas={areas}
        hours={hours}
        specialDays={specialDays}
        orderingEnabled={settings.orderingEnabled}
        pauseMessage={settings.pauseMessage}
        deliveryEnabled={settings.deliveryEnabled}
        pickupEnabled={settings.pickupEnabled}
        address={settings.address}
        phone={settings.phone}
      />
    </div>
  );
}
