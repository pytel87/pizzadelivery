import type { Metadata } from "next";
import Link from "next/link";
import { MenuGallery } from "@/components/menu-gallery";
import { CategoryBar } from "@/components/menu-ui";
import { getSiteData } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "Restaurace",
  description:
    "Restaurace Delivery Pizza & Grill v Rakovníku – otevírací doba a jídelní lístek včetně nápojů, vína a piva.",
  alternates: { canonical: "/restaurace" },
};

export default async function RestaurantPage() {
  const { settings } = await getSiteData();
  const pages = settings.menuImages;

  return (
    <div className="mx-auto max-w-6xl px-4">
      <div className="max-w-3xl space-y-3 pt-10 text-lg text-fg/85">
        <h1 className="display pb-1 text-6xl text-fg sm:text-7xl">Restaurace</h1>
        {settings.restaurantIntro && <p className="whitespace-pre-line">{settings.restaurantIntro}</p>}
        <p className="text-base text-fg/70">
          Chcete jídlo domů? Rozvoz a osobní odběr objednáte v sekci{" "}
          <Link href="/objednej-si" className="font-semibold text-accent underline">
            Objednat
          </Link>
          .
        </p>
      </div>

      <section className="mt-12">
        <CategoryBar title="Jídelní lístek" color="var(--menu-red)" note="jídla i nápoje" />
        {pages.length === 0 ? (
          <p className="mt-6 rounded-xl bg-surface p-6 text-muted">Jídelní lístek připravujeme.</p>
        ) : (
          <div className="mt-6 space-y-3">
            <MenuGallery pages={pages} />
            <p className="text-sm text-muted">Klepnutím na stranu ji otevřete. Další klepnutí text přiblíží.</p>
          </div>
        )}
      </section>
    </div>
  );
}
