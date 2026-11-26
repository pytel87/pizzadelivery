import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { CategoryForm } from "./category-form";

// Admin screens show live data and are never prerendered.
export const instant = false;

export default async function CategoriesPage() {
  const [cats, counts] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id)),
    db
      .select({ categoryId: products.categoryId, count: sql<number>`count(*)::int` })
      .from(products)
      .groupBy(products.categoryId),
  ]);
  const countBy = new Map(counts.map((c) => [c.categoryId, c.count]));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="display text-5xl">Kategorie</h1>
      <p className="text-sm text-muted">Pořadí určuje, jak jdou kategorie v menu za sebou (menší číslo = výš).</p>
      <div className="space-y-3">
        {cats.map((c) => (
          <CategoryForm key={c.id} category={c} productCount={countBy.get(c.id) ?? 0} />
        ))}
      </div>
      <h2 className="pt-4 text-xl font-semibold">Nová kategorie</h2>
      <CategoryForm category={null} productCount={0} nextSortOrder={(cats.at(-1)?.sortOrder ?? 0) + 10} />
    </div>
  );
}
