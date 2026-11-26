import { asc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/db";
import { categories, products, productVariants } from "@/db/schema";
import { ProductForm } from "./product-form";

// Admin screens show live data and are never prerendered.
export const instant = false;

export default async function ProductEditPage({ params, searchParams }: PageProps<"/admin/produkty/[id]">) {
  const [{ id }, { kategorie }] = await Promise.all([params, searchParams]);
  const cats = await db.select().from(categories).orderBy(asc(categories.sortOrder), asc(categories.id));

  let product = null;
  let variants: { id: number | null; name: string; price: number }[] = [{ id: null, name: "", price: 0 }];
  if (id !== "novy") {
    const productId = Number(id);
    if (!Number.isInteger(productId)) notFound();
    [product] = await db.select().from(products).where(eq(products.id, productId));
    if (!product) notFound();
    variants = (
      await db
        .select()
        .from(productVariants)
        .where(eq(productVariants.productId, productId))
        .orderBy(asc(productVariants.sortOrder))
    ).map((v) => ({ id: v.id, name: v.name, price: v.price }));
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/admin/produkty" className="text-sm text-muted hover:text-fg">
        ← Zpět na jídla
      </Link>
      <h1 className="display text-5xl">{product ? product.name : "Nové jídlo"}</h1>
      <ProductForm
        product={product}
        variants={variants}
        categories={cats.map((c) => ({ id: c.id, name: c.name }))}
        defaultCategoryId={Number(kategorie) || cats[0]?.id}
      />
    </div>
  );
}
