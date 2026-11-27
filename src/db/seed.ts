// Seeds the database with the menu, hours and delivery areas taken from the
// original pizzadelivery.cz and uploads the product photos (seed/images) to
// Vercel Blob. Refuses to run on a non-empty database unless --reset is passed
// (which wipes menu/settings but keeps orders).
import { readFile } from "node:fs/promises";
import path from "node:path";
import { put } from "@vercel/blob";
import { config } from "dotenv";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import seedJson from "./seed-data.json";

type SeedProduct = {
  name: string;
  number: number | null;
  description: string;
  spicy: number;
  allergens: string;
  ageRestricted: boolean;
  imageUrl: string | null;
  variants: { name: string; price: number }[];
};
type SeedCategory = { name: string; slug: string; description: string | null; products: SeedProduct[] };
const seedData = seedJson as SeedCategory[];

config({ path: [".env.local", ".env"] });

const AREAS: [number, string[]][] = [
  [0, ["Rakovník"]],
  [500, ["Lubná", "Lužná I"]],
  [600, ["Senec", "Lišany", "Olešná"]],
  [700, ["Lužná II", "Senomaty", "Pavlíkov", "Brant"]],
  [800, ["Chrášťany", "Kněževes", "Nový Dům", "Příčina", "Nouzov", "Horní Chlum"]],
  [900, ["Petrovice", "Krupá", "Hředle", "Hvozd", "Hostokryje", "Žďáry", "Dolní Chlum", "Ryšín", "Šanov", "Panoší Újezd", "Všetaty"]],
  [1000, ["Kolešovice", "Pšovlky", "Lašovice", "Nový Dvůr", "Hořesedly", "Tytry", "Krušovice", "Pustověty", "Přílepy", "Mutějovice", "Nesuchyně", "Zavidov", "Malinová"]],
];

// Section colours of the printed menu.
const CATEGORY_COLORS: Record<string, string> = {
  "tydenni-jidla": "#bd1620",
  pizzy: "#bd1620",
  "zapekane-noky": "#f8b133",
  burgery: "#e30514",
  "hlavni-jidla": "#00963f",
  svacinky: "#00963f",
  "domaci-omacky": "#f8b133",
  piti: "#0087c9",
  "ingredience-navic": "#f8b133",
};

function pizzaSubgroup(number: number | null) {
  if (number == null) return null;
  if (number <= 4) return "Klasické";
  if (number <= 13) return "Oblíbené";
  if (number <= 19) return "Srdcovky";
  return "Akční pizza";
}

async function uploadImage(localPath: string | null) {
  if (!localPath) return null;
  const file = path.basename(localPath);
  const body = await readFile(path.join(process.cwd(), "seed/images", file));
  const blob = await put(`menu/${file}`, body, {
    access: "public",
    contentType: "image/jpeg",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  return blob.url;
}

async function main() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new Error("BLOB_READ_WRITE_TOKEN is not set");
  const reset = process.argv.includes("--reset");
  const client = postgres(process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL!, { max: 1 });
  const db = drizzle(client, { schema });

  const [{ count }] = await db.select({ count: sql<number>`count(*)::int` }).from(schema.categories);
  if (count > 0 && !reset) {
    console.log("Database already contains a menu, skipping. Use --reset to overwrite.");
    await client.end();
    return;
  }

  console.log("Uploading product images to Vercel Blob…");
  const imageUrls = new Map<string, string | null>();
  const allProducts = seedData.flatMap((c) => c.products);
  for (let i = 0; i < allProducts.length; i += 8) {
    await Promise.all(
      allProducts.slice(i, i + 8).map(async (p) => imageUrls.set(p.name, await uploadImage(p.imageUrl))),
    );
  }

  const hero = await put("site/hero.jpg", await readFile(path.join(process.cwd(), "seed/images/hero.jpg")), {
    access: "public",
    contentType: "image/jpeg",
    addRandomSuffix: false,
    allowOverwrite: true,
  });

  // The printed fold-out menu, sliced into its six panels.
  const menuCard: string[] = [];
  for (let i = 1; i <= 6; i++) {
    const page = await put(`jidelni-listek/strana-${i}.png`, await readFile(path.join(process.cwd(), `seed/images/jidelni-listek-${i}.png`)), {
      access: "public",
      contentType: "image/png",
      addRandomSuffix: false,
      allowOverwrite: true,
    });
    menuCard.push(page.url);
  }

  await db.transaction(async (tx) => {
    if (reset) {
      await tx.execute(sql`truncate product_variants, products, categories, opening_hours, special_days, delivery_areas, settings restart identity cascade`);
    }

    for (const [ci, cat] of seedData.entries()) {
      const [category] = await tx
        .insert(schema.categories)
        .values({
          slug: cat.slug,
          name: cat.name,
          description: cat.description,
          color: CATEGORY_COLORS[cat.slug] ?? "#bd1620",
          sortOrder: ci * 10,
        })
        .returning();
      for (const [pi, p] of cat.products.entries()) {
        const [product] = await tx
          .insert(schema.products)
          .values({
            categoryId: category.id,
            name: p.name,
            number: p.number,
            subgroup: cat.slug === "pizzy" ? pizzaSubgroup(p.number) : null,
            isFeatured: cat.slug === "pizzy" && pi < 6,
            description: p.description,
            imageUrl: imageUrls.get(p.name) ?? null,
            spicy: p.spicy,
            allergens: p.allergens,
            ageRestricted: p.ageRestricted,
            sortOrder: pi * 10,
          })
          .returning();
        await tx.insert(schema.productVariants).values(
          p.variants.map((v, vi) => ({ productId: product.id, name: v.name, price: v.price, sortOrder: vi })),
        );
      }
    }

    const weekdays = [1, 2, 3, 4, 5].map((weekday) => ({ weekday, isOpen: true, opensAt: "10:00", closesAt: "21:00", lastOrderAt: "20:30" }));
    const weekend = [6, 7].map((weekday) => ({ weekday, isOpen: true, opensAt: "11:00", closesAt: "21:00", lastOrderAt: "20:30" }));
    await tx.insert(schema.openingHours).values([...weekdays, ...weekend]);

    let sortOrder = 0;
    await tx.insert(schema.deliveryAreas).values(
      AREAS.flatMap(([minOrder, names]) => names.map((name) => ({ name, minOrder, fee: 0, sortOrder: sortOrder++ }))),
    );

    await tx.insert(schema.settings).values({ key: "site", value: { heroImageUrl: hero.url, menuImages: menuCard } });

  });

  console.log("Seed complete.");
  await client.end();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
