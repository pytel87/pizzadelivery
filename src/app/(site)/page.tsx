import type { Metadata } from "next";
import Link from "next/link";
import { CategoryBar } from "@/components/menu-ui";
import { MenuItem } from "@/components/menu-item";
import { OpenStatus } from "@/components/open-status";
import { ParallaxPhoto } from "@/components/parallax-photo";
import { groupAreas } from "@/lib/areas";
import { formatDayRange, formatPrice, telHref } from "@/lib/format";
import { groupWeeklyHours } from "@/lib/hours";
import { getSiteData } from "@/lib/site-data";
import { SITE_URL } from "@/lib/site-url";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function HomePage() {
  const { settings, hours, specialDays, menu, areas, featured } = await getSiteData();
  // Dishes picked in admin; without any, fall back to the first pizzas under a neutral title.
  const pizzaCategory = menu.find((c) => c.slug === "pizzy") ?? menu[0];
  const showcase = featured.length
    ? { title: "Doporučujeme", color: "var(--menu-red)", items: featured }
    : {
        title: "Naše pizzy",
        color: pizzaCategory?.color ?? "var(--menu-red)",
        items: (pizzaCategory?.products.slice(0, 6) ?? []).map((product) => ({ product, color: pizzaCategory!.color })),
      };
  const areaGroups = groupAreas(areas);
  const lastOrder = hours.find((h) => h.isOpen)?.lastOrderAt;

  // Tells search engines this is a restaurant with delivery: address, map pin,
  // phone, menu and the online order page.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: settings.businessName,
    url: SITE_URL,
    telephone: settings.phone.replace(/\s/g, ""),
    ...(settings.email && { email: settings.email }),
    ...(settings.heroImageUrl && { image: settings.heroImageUrl }),
    address: { "@type": "PostalAddress", ...parseAddress(settings.address), addressCountry: "CZ" },
    geo: { "@type": "GeoCoordinates", latitude: settings.mapLat, longitude: settings.mapLng },
    servesCuisine: ["Pizza", "Burgery", "Česká kuchyně"],
    priceRange: "Kč",
    hasMenu: `${SITE_URL}/restaurace`,
    acceptsReservations: false,
    ...(settings.facebookUrl && { sameAs: [settings.facebookUrl] }),
    potentialAction: {
      "@type": "OrderAction",
      target: `${SITE_URL}/objednej-si`,
      deliveryMethod: ["http://purl.org/goodrelations/v1#DeliveryModeOwnFleet", "http://purl.org/goodrelations/v1#DeliveryModePickUp"],
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        // Escape "<" so content can never close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <ParallaxPhoto src={settings.heroImageUrl || null} variant="hero" priority className="h-[82svh] min-h-[560px]">
        <div className="mx-auto flex h-full max-w-6xl flex-col justify-center px-4 py-16">
          {/* Scales with the viewport so "Pizza & Grill" never overflows on narrow phones. */}
          <h1 className="display text-[clamp(3rem,12vw,7.5rem)] leading-[0.97] drop-shadow-lg">
            <span className="sr-only">Delivery Pizza &amp; Grill Rakovník</span>
            <span aria-hidden>
              Delivery
              <br />
              Pizza<span className="mx-[0.06em] text-[0.55em]">&amp;</span>Grill
              <br />
              Rakovn
              <CompactAcuteI />k
            </span>
          </h1>
          <p className="mt-5 max-w-md text-lg text-white/90">
            Poctivá pizza, burgery a zapékané noky. Vozíme po Rakovníku a do okolních obcí.
          </p>
          <OpenStatus
            onPhoto
            className="mt-6 w-fit"
            hours={hours}
            specialDays={specialDays}
            orderingEnabled={settings.orderingEnabled}
            pauseMessage={settings.pauseMessage}
          />
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/objednej-si" className="btn-primary px-8 py-3.5 text-base uppercase">
              Objednat online
            </Link>
            <a
              href={telHref(settings.phone)}
              className="btn border border-white/70 px-8 py-3.5 text-base text-white hover:bg-white hover:text-fg"
            >
              {settings.phone}
            </a>
          </div>
        </div>
      </ParallaxPhoto>

      <section className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-6xl divide-line px-4 text-center sm:grid-cols-3 sm:divide-x">
          <Fact color="bg-menu-green" title="Rozvoz zdarma" text="Po Rakovníku i do okolí" />
          <Fact color="bg-menu-red" title={lastOrder ? `Objednávky do ${lastOrder}` : "Objednávky online"} text="Každý den" />
          <Fact color="bg-menu-blue" title="Platba při převzetí" text="Nic neplatíte předem" />
        </div>
      </section>

      {showcase.items.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 pt-14">
          <CategoryBar title={showcase.title} color={showcase.color} />
          <div className="grid gap-x-12 lg:grid-cols-2">
            {showcase.items.map(({ product, color }) => (
              <MenuItem key={product.id} product={product} accent={color} />
            ))}
          </div>
          <div className="mt-8 text-center">
            <Link href="/objednej-si" className="btn-primary px-8 py-3 uppercase">
              Kompletní nabídka
            </Link>
          </div>
        </section>
      )}

      <section className="mx-auto grid max-w-6xl gap-10 px-4 pt-16 md:grid-cols-2">
        <div>
          <CategoryBar title="Otevírací doba" color="var(--menu-green)" />
          <p className="mt-4 mb-1 text-sm font-extrabold uppercase">Rozvoz a objednávky</p>
          <ul className="divide-y divide-dashed divide-line">
            {groupWeeklyHours(hours).map((g) => (
              <li key={g.from} className="flex justify-between py-2">
                <span>{formatDayRange(g.from, g.to)}</span>
                <span className="font-bold">{g.isOpen ? `${g.opensAt} – ${g.closesAt}` : "Zavřeno"}</span>
              </li>
            ))}
          </ul>
          {lastOrder && <p className="mt-2 text-sm text-muted">Poslední objednávka {lastOrder}.</p>}
          {specialDays.length > 0 && (
            <div className="mt-4 border-l-4 border-menu-orange bg-surface p-4 text-sm">
              <p className="mb-1 font-bold">Změny otevírací doby</p>
              <ul className="space-y-1 text-muted">
                {specialDays.slice(0, 5).map((d) => (
                  <li key={d.date}>
                    {d.date.split("-").reverse().map(Number).join(". ")}:{" "}
                    {d.isOpen ? `${d.opensAt} – ${d.closesAt}` : "zavřeno"}
                    {d.note && ` (${d.note})`}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="mt-6 mb-1 text-sm font-extrabold uppercase">Restaurace</p>
          <p className="whitespace-pre-line">{settings.restaurantHours}</p>
          <Link href="/restaurace" className="mt-2 inline-block text-sm font-semibold text-accent hover:underline">
            Jídelní lístek restaurace →
          </Link>
        </div>

        <div>
          <CategoryBar title="Rozvoz zdarma" color="var(--menu-blue)" />
          <p className="mt-4 mb-4 text-muted">{settings.deliveryInfo}</p>
          <ul className="space-y-3 text-sm">
            {areaGroups.map(({ minOrder, fee, names }) => (
              <li key={`${minOrder}:${fee}`} className="flex gap-4">
                <span className="w-24 shrink-0 font-extrabold whitespace-nowrap">
                  {minOrder === 0 ? "Bez minima" : `od ${formatPrice(minOrder)}`}
                </span>
                <span className="text-fg/75">
                  {names.join(", ")}
                  {fee > 0 && <span className="text-muted"> · doprava {formatPrice(fee)}</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}

function Fact({ color, title, text }: { color: string; title: string; text: string }) {
  return (
    <div className="flex items-center gap-4 border-b border-line py-4 text-left last:border-0 sm:flex-col sm:gap-1 sm:border-0 sm:py-5 sm:text-center">
      <span className={`h-8 w-1.5 shrink-0 rounded-full sm:h-1.5 sm:w-8 ${color}`} />
      <div>
        <p className="font-extrabold uppercase">{title}</p>
        <p className="text-sm text-muted">{text}</p>
      </div>
    </div>
  );
}

// Oswald's capital Í has a tall accent that collides with the line above at
// tight line spacing, so the hero draws a shorter acute over a plain I.
function CompactAcuteI() {
  return (
    <span className="relative inline-block">
      I
      <svg
        viewBox="0 0 12 10"
        aria-hidden
        className="absolute top-[0.04em] left-1/2 h-[0.11em] w-auto -translate-x-[30%]"
        fill="currentColor"
      >
        <path d="M4.2 10 7.6 0H12L6.9 10Z" />
      </svg>
    </span>
  );
}

// "Vysoká 92, 269 01 Rakovník" -> street / postcode / town for structured data.
function parseAddress(address: string) {
  const match = address.match(/^(.*?),\s*(\d{3}\s?\d{2})\s+(.+)$/);
  if (!match) return { streetAddress: address };
  return { streetAddress: match[1].trim(), postalCode: match[2], addressLocality: match[3].trim() };
}
