"use server";

import { and, eq, inArray, sql } from "drizzle-orm";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import {
  categories,
  deliveryAreas,
  openingHours,
  orders,
  products,
  productVariants,
  settings,
  specialDays,
} from "@/db/schema";
import { checkPassword, endSession, requireAdmin, startSession } from "@/lib/auth";
import { deleteImage, uploadImage } from "@/lib/blob";
import { sendOrderDeclinedEmail } from "@/lib/email";
import { geocodeAddress } from "@/lib/geocode";
import { parseEmailList, parseSettings, SETTINGS_KEY, siteSettingsSchema } from "@/lib/settings";
import { SITE_TAG } from "@/lib/site-data";

export type ActionState = { ok?: boolean; error?: string; message?: string } | null;

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Čas ve formátu HH:MM");
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Datum ve formátu RRRR-MM-DD");
const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());
const optionalText = z.preprocess((v) => (typeof v === "string" && v.trim() ? v.trim() : null), z.string().nullable());
const optionalInt = z.preprocess((v) => (v === "" || v == null ? null : Number(v)), z.number().int().nullable());

function slugify(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function fail(err: unknown): ActionState {
  if (err instanceof z.ZodError) return { error: err.issues[0]?.message ?? "Neplatná data." };
  if (err instanceof Error && !("digest" in err)) return { error: err.message };
  throw err;
}

function publish() {
  updateTag(SITE_TAG);
}

// --- Auth -------------------------------------------------------------------

export async function login(_: ActionState, formData: FormData): Promise<ActionState> {
  const password = String(formData.get("password") ?? "");
  if (!checkPassword(password)) {
    // Slow down guessing.
    await new Promise((r) => setTimeout(r, 1000));
    return { error: "Nesprávné heslo." };
  }
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

// --- Orders -----------------------------------------------------------------

export async function acceptOrder(id: number) {
  await requireAdmin();
  await db
    .update(orders)
    .set({ status: "accepted", acceptedAt: new Date() })
    .where(and(eq(orders.id, id), eq(orders.status, "new")));
}

export async function declineOrder(id: number, reason: string) {
  await requireAdmin();
  const [declined] = await db
    .update(orders)
    .set({ status: "cancelled", cancelReason: reason.trim().slice(0, 300) || null, completedAt: new Date() })
    .where(and(eq(orders.id, id), eq(orders.status, "new")))
    .returning({ id: orders.id });
  // The customer learns about it by e-mail (sent after the response).
  if (declined) after(() => sendOrderDeclinedEmail(id));
}

export async function cancelOrder(id: number, reason: string) {
  await requireAdmin();
  const [cancelled] = await db
    .update(orders)
    .set({ status: "cancelled", cancelReason: reason.trim().slice(0, 300) || null, completedAt: new Date() })
    .where(and(eq(orders.id, id), inArray(orders.status, ["accepted", "completed"])))
    .returning({ id: orders.id });
  if (cancelled) after(() => sendOrderDeclinedEmail(id));
}

// Permanent; meant for test or spam orders. No e-mail is sent.
export async function deleteOrder(id: number) {
  await requireAdmin();
  await db.delete(orders).where(eq(orders.id, id));
}

// --- Products ---------------------------------------------------------------

const productSchema = z.object({
  id: optionalInt,
  name: z.string().trim().min(1, "Vyplňte název."),
  number: optionalInt,
  subgroup: optionalText,
  categoryId: z.coerce.number().int().positive("Vyberte kategorii."),
  description: z.string().trim().default(""),
  spicy: z.coerce.number().int().min(0).max(3),
  allergens: z.string().default(""),
  ageRestricted: checkbox,
  isActive: checkbox,
  isAvailable: checkbox,
  isFeatured: checkbox,
  sortOrder: z.coerce.number().int().default(0),
  removeImage: checkbox,
  variants: z
    .array(
      z.object({
        id: z.number().int().nullable(),
        name: z.string().trim(),
        price: z.number().int().min(0, "Cena nesmí být záporná."),
      }),
    )
    .min(1, "Zadejte alespoň jednu cenu."),
});

export async function saveProduct(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  let productId: number;
  try {
    const data = productSchema.parse({
      ...Object.fromEntries(formData),
      allergens: formData.getAll("allergens").join(","),
      variants: JSON.parse(String(formData.get("variants") ?? "[]")),
    });
    if (data.variants.length > 1 && data.variants.some((v) => !v.name)) {
      throw new Error("Pokud má jídlo více cen, pojmenujte každou variantu (např. 23 cm / 34 cm).");
    }

    const [existing] = data.id ? await db.select().from(products).where(eq(products.id, data.id)) : [];
    let imageUrl = existing?.imageUrl ?? null;
    const file = formData.get("image");
    if (file instanceof File && file.size > 0) {
      imageUrl = await uploadImage(file, "products");
      await deleteImage(existing?.imageUrl);
    } else if (data.removeImage) {
      await deleteImage(existing?.imageUrl);
      imageUrl = null;
    }

    const values = {
      name: data.name,
      number: data.number,
      subgroup: data.subgroup,
      categoryId: data.categoryId,
      description: data.description,
      spicy: data.spicy,
      allergens: data.allergens,
      ageRestricted: data.ageRestricted,
      isActive: data.isActive,
      isAvailable: data.isAvailable,
      isFeatured: data.isFeatured,
      sortOrder: data.sortOrder,
      imageUrl,
      updatedAt: new Date(),
    };

    productId = await db.transaction(async (tx) => {
      const id = existing
        ? (await tx.update(products).set(values).where(eq(products.id, existing.id)).returning())[0].id
        : (await tx.insert(products).values(values).returning())[0].id;

      // Update variants in place so cart items (keyed by variant id) stay valid.
      const current = await tx.select().from(productVariants).where(eq(productVariants.productId, id));
      const keep = new Set<number>();
      for (const [i, v] of data.variants.entries()) {
        const match = v.id ? current.find((c) => c.id === v.id) : undefined;
        if (match) {
          keep.add(match.id);
          await tx
            .update(productVariants)
            .set({ name: v.name, price: v.price, sortOrder: i })
            .where(eq(productVariants.id, match.id));
        } else {
          await tx.insert(productVariants).values({ productId: id, name: v.name, price: v.price, sortOrder: i });
        }
      }
      const removed = current.filter((c) => !keep.has(c.id)).map((c) => c.id);
      if (removed.length) await tx.delete(productVariants).where(inArray(productVariants.id, removed));
      return id;
    });
  } catch (err) {
    return fail(err);
  }
  publish();
  redirect(`/admin/produkty?ulozeno=${productId}`);
}

export async function setProductFlag(id: number, flag: "isActive" | "isAvailable" | "isFeatured", value: boolean) {
  await requireAdmin();
  await db
    .update(products)
    .set({ [flag]: value, updatedAt: new Date() })
    .where(eq(products.id, id));
  publish();
}

export async function deleteProduct(id: number) {
  await requireAdmin();
  const [product] = await db.delete(products).where(eq(products.id, id)).returning();
  await deleteImage(product?.imageUrl);
  publish();
  redirect("/admin/produkty");
}

// --- Categories -------------------------------------------------------------

const categorySchema = z.object({
  id: optionalInt,
  name: z.string().trim().min(1, "Vyplňte název."),
  description: optionalText,
  color: z.string().regex(/^#[0-9a-f]{6}$/i, "Neplatná barva."),
  sortOrder: z.coerce.number().int().default(0),
  isActive: checkbox,
});

export async function saveCategory(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const data = categorySchema.parse(Object.fromEntries(formData));
    const values = {
      name: data.name,
      description: data.description,
      color: data.color,
      sortOrder: data.sortOrder,
      isActive: data.isActive,
    };
    if (data.id) {
      await db.update(categories).set(values).where(eq(categories.id, data.id));
    } else {
      let slug = slugify(data.name) || "kategorie";
      const [taken] = await db.select().from(categories).where(eq(categories.slug, slug));
      if (taken) slug = `${slug}-${Date.now().toString(36)}`;
      await db.insert(categories).values({ ...values, slug });
    }
  } catch (err) {
    return fail(err);
  }
  publish();
  return { ok: true, message: "Uloženo" };
}

export async function deleteCategory(id: number): Promise<ActionState> {
  await requireAdmin();
  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products)
    .where(eq(products.categoryId, id));
  if (count > 0) return { error: "Kategorie obsahuje jídla. Nejdřív je přesuňte nebo smažte." };
  await db.delete(categories).where(eq(categories.id, id));
  publish();
  return { ok: true };
}

// --- Opening hours ----------------------------------------------------------

export async function saveOpeningHours(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const rows = [1, 2, 3, 4, 5, 6, 7].map((weekday) => {
      const row = z
        .object({ isOpen: checkbox, opensAt: time, closesAt: time, lastOrderAt: time })
        .parse({
          isOpen: formData.get(`isOpen-${weekday}`),
          opensAt: formData.get(`opensAt-${weekday}`),
          closesAt: formData.get(`closesAt-${weekday}`),
          lastOrderAt: formData.get(`lastOrderAt-${weekday}`),
        });
      if (row.isOpen && (row.opensAt >= row.closesAt || row.lastOrderAt > row.closesAt || row.lastOrderAt < row.opensAt)) {
        throw new Error("Zkontrolujte časy: otevření < poslední objednávka ≤ zavření.");
      }
      return { weekday, ...row };
    });
    await db.transaction(async (tx) => {
      for (const row of rows) {
        await tx
          .insert(openingHours)
          .values(row)
          .onConflictDoUpdate({ target: openingHours.weekday, set: row });
      }
    });
  } catch (err) {
    return fail(err);
  }
  publish();
  return { ok: true, message: "Otevírací doba uložena" };
}

const specialDaySchema = z
  .object({
    date,
    isOpen: checkbox,
    opensAt: z.preprocess((v) => v || null, time.nullable()),
    closesAt: z.preprocess((v) => v || null, time.nullable()),
    lastOrderAt: z.preprocess((v) => v || null, time.nullable()),
    note: z.string().trim().default(""),
  })
  .refine((d) => !d.isOpen || (d.opensAt && d.closesAt), { message: "Pro otevřený den vyplňte časy." });

export async function saveSpecialDay(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const data = specialDaySchema.parse(Object.fromEntries(formData));
    await db.insert(specialDays).values(data).onConflictDoUpdate({ target: specialDays.date, set: data });
  } catch (err) {
    return fail(err);
  }
  publish();
  return { ok: true, message: "Uloženo" };
}

export async function deleteSpecialDay(dateValue: string) {
  await requireAdmin();
  await db.delete(specialDays).where(eq(specialDays.date, dateValue));
  publish();
}

// --- Delivery areas ---------------------------------------------------------

const areaSchema = z.object({
  id: optionalInt,
  name: z.string().trim().min(1, "Vyplňte obec."),
  minOrder: z.coerce.number().int().min(0),
  fee: z.coerce.number().int().min(0),
  sortOrder: z.coerce.number().int().default(0),
});

export async function saveArea(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const { id, ...values } = areaSchema.parse(Object.fromEntries(formData));
    if (id) await db.update(deliveryAreas).set(values).where(eq(deliveryAreas.id, id));
    else await db.insert(deliveryAreas).values(values);
  } catch (err) {
    if (err instanceof Error && "code" in err && err.code === "23505") return { error: "Tato obec už v seznamu je." };
    return fail(err);
  }
  publish();
  return { ok: true, message: "Uloženo" };
}

export async function deleteArea(id: number) {
  await requireAdmin();
  await db.delete(deliveryAreas).where(eq(deliveryAreas.id, id));
  publish();
}

// --- Settings ---------------------------------------------------------------

async function readSettings() {
  const [row] = await db.select().from(settings).where(eq(settings.key, SETTINGS_KEY));
  return parseSettings(row?.value);
}

async function writeSettings(value: z.infer<typeof siteSettingsSchema>) {
  await db
    .insert(settings)
    .values({ key: SETTINGS_KEY, value })
    .onConflictDoUpdate({ target: settings.key, set: { value } });
  publish();
}

export async function saveSettings(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const current = await readSettings();
    const next = siteSettingsSchema.parse({
      ...current,
      ...Object.fromEntries(
        [...formData.entries()]
          .filter(
            ([k, v]) =>
              !k.startsWith("$") &&
              typeof v === "string" &&
              !["removeImage", "heroImageUrl", "mapLat", "mapLng"].includes(k),
          )
          .map(([k, v]) => [k, String(v).trim()]),
      ),
      orderingEnabled: formData.get("orderingEnabled") === "on",
      deliveryEnabled: formData.get("deliveryEnabled") === "on",
      pickupEnabled: formData.get("pickupEnabled") === "on",
      defaultEtaMinutes: Number(formData.get("defaultEtaMinutes") ?? current.defaultEtaMinutes),
    });
    if (!next.deliveryEnabled && !next.pickupEnabled) throw new Error("Povolte alespoň rozvoz nebo osobní odběr.");
    if (next.address !== current.address) {
      const point = await geocodeAddress(next.address);
      if (point) {
        next.mapLat = point.lat;
        next.mapLng = point.lng;
      }
    }
    const hero = formData.get("image");
    if (hero instanceof File && hero.size > 0) {
      next.heroImageUrl = await uploadImage(hero, "site");
      if (current.heroImageUrl !== next.heroImageUrl) await deleteImage(current.heroImageUrl);
    } else if (formData.get("removeImage") === "true") {
      await deleteImage(current.heroImageUrl);
      next.heroImageUrl = "";
    }
    const emails = parseEmailList(next.notifyEmails);
    const invalid = emails.find((e) => !z.email().safeParse(e).success);
    if (invalid) throw new Error(`Neplatný e-mail pro upozornění: ${invalid}`);
    next.notifyEmails = emails.join(", ");
    await writeSettings(next);
  } catch (err) {
    return fail(err);
  }
  return { ok: true, message: "Nastavení uloženo" };
}

// --- Printed menu (jídelní lístek) -------------------------------------------

export async function addMenuImage(_: ActionState, formData: FormData): Promise<ActionState> {
  await requireAdmin();
  try {
    const file = formData.get("image");
    if (!(file instanceof File) || file.size === 0) throw new Error("Vyberte obrázek.");
    const url = await uploadImage(file, "jidelni-listek");
    const current = await readSettings();
    await writeSettings({ ...current, menuImages: [...current.menuImages, url] });
  } catch (err) {
    return fail(err);
  }
  return { ok: true, message: "Obrázek přidán" };
}

export async function removeMenuImage(url: string) {
  await requireAdmin();
  const current = await readSettings();
  await writeSettings({ ...current, menuImages: current.menuImages.filter((u) => u !== url) });
  await deleteImage(url);
}

export async function removeAllMenuImages() {
  await requireAdmin();
  const current = await readSettings();
  await writeSettings({ ...current, menuImages: [] });
  await Promise.all(current.menuImages.map((url) => deleteImage(url)));
}

export async function moveMenuImage(url: string, direction: -1 | 1) {
  await requireAdmin();
  const current = await readSettings();
  const list = [...current.menuImages];
  const from = list.indexOf(url);
  const to = from + direction;
  if (from < 0 || to < 0 || to >= list.length) return;
  [list[from], list[to]] = [list[to], list[from]];
  await writeSettings({ ...current, menuImages: list });
}

export async function setOrderingEnabled(enabled: boolean, pauseMessage?: string) {
  await requireAdmin();
  const current = await readSettings();
  await writeSettings({
    ...current,
    orderingEnabled: enabled,
    pauseMessage: pauseMessage !== undefined ? pauseMessage.trim() : current.pauseMessage,
  });
}
