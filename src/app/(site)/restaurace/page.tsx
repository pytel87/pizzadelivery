import type { Metadata } from "next";
import Link from "next/link";
import { MenuGallery } from "@/components/menu-gallery";
import { CategoryBar } from "@/components/menu-ui";
import { telHref } from "@/lib/format";
import { getSiteData } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "Restaurace",
  description:
    "Restaurace Delivery Pizza & Grill v Rakovníku – otevírací doba a jídelní lístek včetně nápojů, vína a piva.",
};

export default async function RestaurantPage() {
  const { settings } = await getSiteData();
  const pages = settings.menuImages;

  return (
    <div className="mx-auto max-w-6xl px-4">
      <div className="grid items-start gap-x-12 gap-y-6 pt-10 md:grid-cols-[3fr_2fr]">
        <div className="space-y-3 text-lg text-fg/85">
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
        <div className="rounded-md border border-line bg-surface p-5">
          <p className="mb-1 text-sm font-extrabold uppercase">Otevírací doba restaurace</p>
          <p className="whitespace-pre-line">{settings.restaurantHours}</p>
          <p className="mt-4 mb-1 text-sm font-extrabold uppercase">Kde nás najdete</p>
          <p>{settings.address}</p>
          <a href={telHref(settings.phone)} className="mt-1 block font-bold hover:text-accent">
            {settings.phone}
          </a>
        </div>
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
