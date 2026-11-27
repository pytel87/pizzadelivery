import type { Metadata } from "next";
import Link from "next/link";
import { CategoryBar } from "@/components/menu-ui";
import { groupAreas } from "@/lib/areas";
import { formatDayRange, formatPrice, telHref } from "@/lib/format";
import { groupWeeklyHours } from "@/lib/hours";
import { getSiteData } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "Kontakt a rozvoz",
  description:
    "Adresa, telefon a otevírací doba Delivery Pizza & Grill v Rakovníku. Seznam obcí, kam vozíme, a minimální objednávky.",
  alternates: { canonical: "/kontakt" },
};

export default async function ContactPage() {
  const { settings, hours, areas } = await getSiteData();
  const { mapLat: lat, mapLng: lng } = settings;
  // OpenStreetMap embed: no API key and no tracking cookies.
  const bbox = [lng - 0.006, lat - 0.003, lng + 0.006, lat + 0.003].join(",");
  const mapSrc = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`;
  const lastOrder = hours.find((h) => h.isOpen)?.lastOrderAt;

  return (
    <div className="mx-auto max-w-6xl px-4">
      <h1 className="display pt-10 pb-6 text-6xl sm:text-7xl">Kontakt</h1>

      <div className="grid gap-10 md:grid-cols-2">
        <div className="space-y-8">
          <section>
            <CategoryBar title="Objednávky a dotazy" color="var(--menu-red)" />
            <a href={telHref(settings.phone)} className="mt-4 block text-4xl font-extrabold tracking-tight hover:text-accent">
              {settings.phone}
            </a>
            {settings.email && (
              <a href={`mailto:${settings.email}`} className="mt-1 block text-lg text-fg/80 hover:text-accent">
                {settings.email}
              </a>
            )}
            <p className="mt-3 text-fg/80">{settings.address}</p>
          </section>

          <section>
            <CategoryBar title="Otevírací doba" color="var(--menu-green)" />
            <p className="mt-4 mb-1 text-sm font-extrabold uppercase">Rozvoz a objednávky</p>
            <ul className="divide-y divide-dashed divide-line">
              {groupWeeklyHours(hours).map((g) => (
                <li key={g.from} className="flex justify-between py-2">
                  <span>{formatDayRange(g.from, g.to)}</span>
                  <span className="font-bold tabular-nums">{g.isOpen ? `${g.opensAt} – ${g.closesAt}` : "Zavřeno"}</span>
                </li>
              ))}
            </ul>
            {lastOrder && <p className="mt-2 text-sm text-muted">Poslední objednávka {lastOrder}.</p>}
            <p className="mt-5 mb-1 text-sm font-extrabold uppercase">Restaurace</p>
            <p className="whitespace-pre-line">{settings.restaurantHours}</p>
            <Link href="/restaurace" className="mt-2 inline-block text-sm font-semibold text-accent hover:underline">
              Restaurace a jídelní lístek →
            </Link>
          </section>

          <p className="text-sm text-muted">Provozovatel: {settings.operator}</p>
        </div>

        <section className="space-y-3">
          <div className="overflow-hidden rounded-md border border-line bg-surface">
            <iframe
              src={mapSrc}
              title={`Mapa – ${settings.address}`}
              loading="lazy"
              className="block aspect-4/3 w-full md:aspect-auto md:h-112"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={settings.mapyUrl || `https://mapy.com/?q=${encodeURIComponent(settings.address)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost"
            >
              Otevřít v Mapy.com
            </a>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-ghost"
            >
              Navigovat
            </a>
          </div>
        </section>
      </div>

      <section className="mt-14">
        <CategoryBar title="Kam vozíme" color="var(--menu-blue)" note="Rozvoz zdarma" />
        <p className="mt-4 mb-2 text-fg/80">{settings.deliveryInfo}</p>
        <div className="grid grid-cols-[6.5rem_1fr] gap-x-6 border-b border-line pt-3 pb-2 text-xs font-bold text-muted uppercase">
          <span>Min. objednávka</span>
          <span>Obce</span>
        </div>
        <ul className="divide-y divide-dashed divide-line">
          {groupAreas(areas).map(({ minOrder, fee, names }) => (
            <li key={`${minOrder}:${fee}`} className="grid grid-cols-[6.5rem_1fr] gap-x-6 py-3">
              <p className="font-extrabold whitespace-nowrap">
                {minOrder === 0 ? "bez minima" : `od ${formatPrice(minOrder)}`}
                {fee > 0 && <span className="block text-sm font-medium text-muted">+ {formatPrice(fee)}</span>}
              </p>
              <p className="text-fg/80">{names.join(", ")}</p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
