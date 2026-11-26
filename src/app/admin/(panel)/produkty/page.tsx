import { asc } from "drizzle-orm";
import Image from "next/image";
import Link from "next/link";
import { db } from "@/db";
import { categories, products, productVariants } from "@/db/schema";
import { formatPrice } from "@/lib/format";
import { ProductFlags } from "./product-flags";

// Admin screens show live data and are never prerendered.
export const instant = false;

export default async function ProductsPage({ searchParams }: PageProps<"/admin/produkty">) {
  const { ulozeno } = await searchParams;
  const [cats, prods, variants] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id)),
    db.select().from(products).orderBy(asc(products.sortOrder), asc(products.id)),
    db.select().from(productVariants).orderBy(asc(productVariants.sortOrder)),
  ]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="display mr-auto text-5xl">Jídla</h1>
        <Link href="/admin/produkty/novy" className="btn-primary">
          + Přidat jídlo
        </Link>
      </div>
      {ulozeno && <p className="rounded-xl bg-ok/10 p-3 text-sm text-ok">Jídlo uloženo a zveřejněno ✓</p>}
      <p className="text-sm text-muted">
        <strong>Skladem</strong> vypněte, když něco dojde (jídlo zůstane v menu jako „vyprodáno“).{" "}
        <strong>Zobrazit</strong> jídlo úplně skryje. <strong>★ Úvodní</strong> ho doporučí na úvodní stránce.
      </p>

      {cats.map((cat) => {
        const items = prods.filter((p) => p.categoryId === cat.id);
        return (
          <section key={cat.id}>
            <h2 className="mb-3 flex items-center gap-3 text-xl font-semibold">
              {cat.name}
              {!cat.isActive && <span className="rounded-full bg-surface-2 px-2 py-0.5 text-xs text-muted">skrytá kategorie</span>}
            </h2>
            {items.length === 0 ? (
              <p className="text-sm text-muted">Žádná jídla.</p>
            ) : (
              <ul className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface">
                {items.map((p) => {
                  const prices = variants.filter((v) => v.productId === p.id);
                  return (
                    <li key={p.id} className={`flex flex-wrap items-center gap-3 p-3 ${p.isActive ? "" : "opacity-50"}`}>
                      <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-black">
                        {p.imageUrl && <Image src={p.imageUrl} alt="" fill sizes="48px" className="object-cover" />}
                      </div>
                      <Link href={`/admin/produkty/${p.id}`} className="min-w-40 flex-1 hover:text-accent">
                        <span className="font-semibold">
                          {p.number != null && `${p.number}. `}
                          {p.name}
                        </span>
                        <span className="block text-xs text-muted">
                          {prices.map((v) => `${v.name ? `${v.name} ` : ""}${formatPrice(v.price)}`).join(" · ")}
                        </span>
                      </Link>
                      <ProductFlags id={p.id} isActive={p.isActive} isAvailable={p.isAvailable} isFeatured={p.isFeatured} />
                      <Link href={`/admin/produkty/${p.id}`} className="btn-ghost px-3 py-1.5 text-xs">
                        Upravit
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
