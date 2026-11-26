import "server-only";
import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import {
  categories,
  deliveryAreas,
  openingHours,
  productVariants,
  products,
  settings,
  specialDays,
} from "@/db/schema";
import { pragueNow } from "./hours";
import { parseSettings, SETTINGS_KEY } from "./settings";

// Everything the public site renders comes from this one cached read.
// Admin mutations call updateTag(SITE_TAG) so changes show up immediately;
// the hourly lifetime covers date-based changes (special days).
export const SITE_TAG = "site";

export type MenuVariant = { id: number; name: string; price: number };
export type MenuProduct = {
  id: number;
  name: string;
  number: number | null;
  subgroup: string | null;
  description: string;
  imageUrl: string | null;
  spicy: number;
  allergens: string;
  ageRestricted: boolean;
  isAvailable: boolean;
  isFeatured: boolean;
  variants: MenuVariant[];
};
export type MenuCategory = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  color: string;
  products: MenuProduct[];
};
export type SiteData = Awaited<ReturnType<typeof getSiteData>>;

export async function getSiteData() {
  "use cache";
  cacheTag(SITE_TAG);
  cacheLife("hours");

  const [settingsRow, cats, prods, variants, hours, special, areas] = await Promise.all([
    db.select().from(settings).where(eq(settings.key, SETTINGS_KEY)),
    db.select().from(categories).where(eq(categories.isActive, true)).orderBy(asc(categories.sortOrder), asc(categories.id)),
    db.select().from(products).where(eq(products.isActive, true)).orderBy(asc(products.sortOrder), asc(products.id)),
    db.select().from(productVariants).orderBy(asc(productVariants.sortOrder), asc(productVariants.id)),
    db.select().from(openingHours).orderBy(asc(openingHours.weekday)),
    db.select().from(specialDays).orderBy(asc(specialDays.date)),
    db.select().from(deliveryAreas).orderBy(asc(deliveryAreas.sortOrder), asc(deliveryAreas.name)),
  ]);

  const variantsByProduct = new Map<number, MenuVariant[]>();
  for (const v of variants) {
    const list = variantsByProduct.get(v.productId) ?? [];
    list.push({ id: v.id, name: v.name, price: v.price });
    variantsByProduct.set(v.productId, list);
  }

  const productsByCategory = new Map<number, MenuProduct[]>();
  for (const p of prods) {
    const productVariantsList = variantsByProduct.get(p.id) ?? [];
    if (productVariantsList.length === 0) continue;
    const item: MenuProduct = {
      id: p.id,
      name: p.name,
      number: p.number,
      subgroup: p.subgroup,
      description: p.description,
      imageUrl: p.imageUrl,
      spicy: p.spicy,
      allergens: p.allergens,
      ageRestricted: p.ageRestricted,
      isAvailable: p.isAvailable,
      isFeatured: p.isFeatured,
      variants: productVariantsList,
    };
    const list = productsByCategory.get(p.categoryId) ?? [];
    list.push(item);
    productsByCategory.set(p.categoryId, list);
  }

  const menu: MenuCategory[] = cats
    .map((c) => ({
      id: c.id,
      slug: c.slug,
      name: c.name,
      description: c.description,
      color: c.color,
      products: productsByCategory.get(c.id) ?? [],
    }))
    .filter((c) => c.products.length > 0);

  // Dishes the client picked for the home page, in menu order, each with its category colour.
  const featured = menu.flatMap((c) =>
    c.products.filter((p) => p.isFeatured).map((product) => ({ product, color: c.color })),
  );

  const today = pragueNow().date;

  return {
    settings: parseSettings(settingsRow[0]?.value),
    menu,
    featured,
    hours: hours.map((h) => ({ ...h })),
    // Past special days are irrelevant to visitors.
    specialDays: special.filter((d) => d.date >= today),
    areas: areas.map((a) => ({ id: a.id, name: a.name, minOrder: a.minOrder, fee: a.fee })),
  };
}
