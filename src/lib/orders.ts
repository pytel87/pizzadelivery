import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, gt, inArray, sql } from "drizzle-orm";
import { after } from "next/server";
import { z } from "zod";
import { db } from "@/db";
import {
  deliveryAreas,
  openingHours,
  orderItems,
  orders,
  products,
  productVariants,
  settings,
  specialDays,
} from "@/db/schema";
import { sendNewOrderEmails } from "./email";
import { getOrderingStatus } from "./hours";
import { parseSettings, SETTINGS_KEY } from "./settings";

export const orderInputSchema = z
  .object({
    items: z
      .array(z.object({ variantId: z.number().int().positive(), quantity: z.number().int().min(1).max(50) }))
      .min(1, "Košík je prázdný.")
      .max(60),
    method: z.enum(["delivery", "pickup"]),
    name: z.string().trim().min(2, "Vyplňte jméno.").max(80),
    phone: z
      .string()
      .trim()
      .transform((v) => v.replace(/[\s-]/g, ""))
      .pipe(z.string().regex(/^(\+\d{3})?\d{9}$/, "Zadejte platné telefonní číslo.")),
    // Required: the confirmation and any cancellation reach the customer by e-mail.
    email: z
      .string()
      .trim()
      .min(1, "Vyplňte e-mail, pošleme na něj potvrzení objednávky.")
      .max(120)
      .pipe(z.email("Zadejte platný e-mail.")),
    street: z.string().trim().max(160).optional(),
    area: z.string().trim().max(80).optional(),
    note: z.string().trim().max(500).optional(),
    time: z.union([z.literal("asap"), z.string().regex(/^\d{2}:\d{2}$/)]),
    ageConfirmed: z.boolean().optional(),
    termsAccepted: z.literal(true, { error: "Je potřeba souhlasit s obchodními podmínkami." }),
    // Bot traps: a hidden field that must stay empty and the time the form was opened.
    website: z.string().max(0).optional(),
    startedAt: z.number().int(),
  })
  .superRefine((v, ctx) => {
    if (v.method === "delivery") {
      if (!v.street || v.street.length < 3) {
        ctx.addIssue({ code: "custom", path: ["street"], message: "Vyplňte ulici a číslo domu." });
      }
      if (!v.area) ctx.addIssue({ code: "custom", path: ["area"], message: "Vyberte obec." });
    }
  });

export type OrderInput = z.input<typeof orderInputSchema>;
export type PlaceOrderResult =
  | { ok: true; publicId: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

class OrderError extends Error {}

function newPublicId() {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = randomBytes(12);
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
}

export async function placeOrder(raw: unknown): Promise<PlaceOrderResult> {
  const parsed = orderInputSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      fieldErrors[key] ??= issue.message;
    }
    return { ok: false, error: "Zkontrolujte prosím vyplněné údaje.", fieldErrors };
  }
  const input = parsed.data;

  // Humans need more than 3 seconds to fill in the checkout.
  if (Date.now() - input.startedAt < 3000) {
    return { ok: false, error: "Objednávku se nepodařilo odeslat, zkuste to prosím znovu." };
  }

  try {
    const [settingsRow, hours, special] = await Promise.all([
      db.select().from(settings).where(eq(settings.key, SETTINGS_KEY)),
      db.select().from(openingHours),
      db.select().from(specialDays),
    ]);
    const site = parseSettings(settingsRow[0]?.value);

    const status = getOrderingStatus({
      hours,
      specialDays: special,
      orderingEnabled: site.orderingEnabled,
      pauseMessage: site.pauseMessage,
    });
    if (status.state === "paused") throw new OrderError(status.message);
    if (status.state === "closed") throw new OrderError("Momentálně je zavřeno, objednávku teď nelze přijmout.");
    if (input.time === "asap" && status.state !== "open") {
      throw new OrderError(`Otevíráme v ${status.today.opensAt}. Vyberte prosím čas doručení.`);
    }
    if (input.time !== "asap" && !status.slots.includes(input.time)) {
      throw new OrderError("Zvolený čas už není dostupný, vyberte prosím jiný.");
    }

    if (input.method === "delivery" && !site.deliveryEnabled) throw new OrderError("Rozvoz je momentálně nedostupný.");
    if (input.method === "pickup" && !site.pickupEnabled) throw new OrderError("Osobní odběr je momentálně nedostupný.");

    // Price every line from the database, never from the client.
    const variantIds = [...new Set(input.items.map((i) => i.variantId))];
    const rows = await db
      .select({
        variantId: productVariants.id,
        variantName: productVariants.name,
        price: productVariants.price,
        productId: products.id,
        productName: products.name,
        isActive: products.isActive,
        isAvailable: products.isAvailable,
        ageRestricted: products.ageRestricted,
      })
      .from(productVariants)
      .innerJoin(products, eq(products.id, productVariants.productId))
      .where(inArray(productVariants.id, variantIds));
    const byVariant = new Map(rows.map((r) => [r.variantId, r]));

    const lines = input.items.map((item) => {
      const row = byVariant.get(item.variantId);
      if (!row || !row.isActive) {
        throw new OrderError("Některá položka v košíku už není v nabídce. Upravte prosím košík.");
      }
      if (!row.isAvailable) throw new OrderError(`${row.productName} je momentálně vyprodáno.`);
      return { ...row, quantity: item.quantity };
    });

    if (lines.some((l) => l.ageRestricted) && !input.ageConfirmed) {
      throw new OrderError("Košík obsahuje alkohol – potvrďte prosím, že je vám 18 let.");
    }

    const subtotal = lines.reduce((sum, l) => sum + l.price * l.quantity, 0);
    let deliveryFee = 0;
    if (input.method === "delivery") {
      const [area] = await db.select().from(deliveryAreas).where(eq(deliveryAreas.name, input.area!));
      if (!area) throw new OrderError("Do vybrané obce bohužel nevozíme.");
      if (subtotal < area.minOrder) {
        throw new OrderError(`Minimální objednávka pro ${area.name} je ${area.minOrder} Kč.`);
      }
      deliveryFee = area.fee;
    }

    // Cheap flood protection: max 3 orders from the same phone in 5 minutes.
    const [{ recent }] = await db
      .select({ recent: sql<number>`count(*)::int` })
      .from(orders)
      .where(and(eq(orders.phone, input.phone), gt(orders.createdAt, sql`now() - interval '5 minutes'`)));
    if (recent >= 3) {
      throw new OrderError("Z tohoto čísla už jsme před chvílí přijali objednávky. Pro další prosím zavolejte.");
    }

    const publicId = newPublicId();
    const orderId = await db.transaction(async (tx) => {
      const [order] = await tx
        .insert(orders)
        .values({
          publicId,
          method: input.method,
          customerName: input.name,
          phone: input.phone,
          email: input.email,
          street: input.method === "delivery" ? input.street! : null,
          area: input.method === "delivery" ? input.area! : null,
          note: input.note || null,
          requestedTime: input.time === "asap" ? null : input.time,
          subtotal,
          deliveryFee,
          total: subtotal + deliveryFee,
        })
        .returning({ id: orders.id });
      await tx.insert(orderItems).values(
        lines.map((l) => ({
          orderId: order.id,
          productId: l.productId,
          productName: l.productName,
          variantName: l.variantName,
          unitPrice: l.price,
          quantity: l.quantity,
        })),
      );
      return order.id;
    });

    // E-mails go out after the response, the customer does not wait for them.
    after(() => sendNewOrderEmails(orderId));
    return { ok: true, publicId };
  } catch (err) {
    if (err instanceof OrderError) return { ok: false, error: err.message };
    console.error("placeOrder failed", err);
    return { ok: false, error: "Objednávku se nepodařilo uložit. Zkuste to prosím znovu nebo nám zavolejte." };
  }
}
