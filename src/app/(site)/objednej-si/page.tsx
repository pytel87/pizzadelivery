import type { Metadata } from "next";
import Link from "next/link";
import { CategoryBar } from "@/components/menu-ui";
import { MenuItem } from "@/components/menu-item";
import { OpenStatus } from "@/components/open-status";
import { ParallaxPhoto } from "@/components/parallax-photo";
import { getSiteData, type MenuProduct } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "Objednat online – pizza, burgery a noky s rozvozem",
  description:
    "Pizza 23 i 34 cm, burgery, zapékané noky, hlavní jídla a pití. Objednejte online s rozvozem po Rakovníku a okolí nebo s osobním odběrem.",
  alternates: { canonical: "/objednej-si" },
};

// Short category notes fit inside the bar like "Průměr 23/34 cm" on the printed menu.
const NOTE_IN_BAR_MAX = 28;

export default async function MenuPage() {
  const { menu, settings, hours, specialDays } = await getSiteData();

  return (
    <>
      <ParallaxPhoto src={settings.heroImageUrl || null} variant="band" className="h-44 sm:h-56">
        <div className="mx-auto flex h-full max-w-6xl flex-col justify-end gap-3 px-4 pb-6">
          <h1 className="display text-6xl leading-none sm:text-7xl">Objednat</h1>
          <OpenStatus
            onPhoto
            className="w-fit"
            hours={hours}
            specialDays={specialDays}
            orderingEnabled={settings.orderingEnabled}
            pauseMessage={settings.pauseMessage}
          />
        </div>
      </ParallaxPhoto>

      <nav
        aria-label="Kategorie"
        className="sticky top-[78px] z-20 sm:top-[86px] border-b border-line bg-white"
      >
        <div className="mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 py-3 scrollbar-none">
          {menu.map((c) => (
            <a
              key={c.id}
              href={`#${c.slug}`}
              className="flex shrink-0 items-center gap-2 rounded-full border border-line px-3.5 py-1.5 text-sm font-bold whitespace-nowrap uppercase hover:border-fg"
            >
              <span className="size-2.5 rounded-full" style={{ backgroundColor: c.color }} />
              {c.name}
            </a>
          ))}
        </div>
      </nav>

      <div className="mx-auto max-w-6xl space-y-14 px-4 pt-10">
        {menu.map((category) => {
          const shortNote = category.description && category.description.length <= NOTE_IN_BAR_MAX;
          return (
            <section key={category.id} id={category.slug} data-anchor aria-labelledby={`h-${category.slug}`}>
              <CategoryBar
                id={`h-${category.slug}`}
                title={category.name}
                color={category.color}
                note={shortNote ? category.description : null}
              />
              {category.description && !shortNote && (
                <p className="mt-2 text-sm text-fg/75 italic">{category.description}</p>
              )}
              {groupBySubgroup(category.products).map((group, i) => (
                <div key={i}>
                  {group.name && (
                    <h3 className="mt-5 -mb-1 text-lg font-bold italic" style={{ color: category.color }}>
                      {group.name}
                    </h3>
                  )}
                  <div className="grid gap-x-12 lg:grid-cols-2">
                    {group.products.map((p) => (
                      <MenuItem key={p.id} product={p} accent={category.color} />
                    ))}
                  </div>
                </div>
              ))}
            </section>
          );
        })}

        <p className="text-sm text-muted">
          Alergeny najdete v detailu jídla (klikněte na fotku nebo název) a v{" "}
          <Link href="/seznam-alergenu" className="underline">
            seznamu alergenů
          </Link>
          . Ceny u pizzy platí pro průměr 23/34 cm.
        </p>
      </div>
    </>
  );
}

// Consecutive products with the same subgroup share one sub-heading ("Klasické", "Oblíbené"…).
function groupBySubgroup(products: MenuProduct[]) {
  const groups: { name: string | null; products: MenuProduct[] }[] = [];
  for (const p of products) {
    const last = groups.at(-1);
    if (last && last.name === p.subgroup) last.products.push(p);
    else groups.push({ name: p.subgroup, products: [p] });
  }
  return groups;
}
