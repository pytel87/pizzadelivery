import "server-only";
import { render } from "@react-email/components";
import { asc, eq } from "drizzle-orm";
import { Resend } from "resend";
import { db } from "@/db";
import { orderItems, orders, settings } from "@/db/schema";
import {
  confirmationText,
  newOrderText,
  NewOrderEmail,
  OrderConfirmationEmail,
  type EmailOrder,
} from "@/emails/order-emails";
import { formatDateTime } from "./format";
import { parseSettings, parseEmailList, SETTINGS_KEY } from "./settings";

// The sender must be on a domain verified in Resend. Without one, Resend's
// test sender only delivers to the address the Resend account belongs to.
const FROM = process.env.EMAIL_FROM ?? "Delivery Pizza <onboarding@resend.dev>";

function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

// Sends the kitchen notification and the customer confirmation. Never throws:
// an email problem must not affect the order, which is already saved.
export async function sendNewOrderEmails(orderId: number) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey?.startsWith("re_")) {
    console.warn("RESEND_API_KEY missing or invalid, skipping order emails");
    return;
  }
  try {
    const [[order], items, [settingsRow]] = await Promise.all([
      db.select().from(orders).where(eq(orders.id, orderId)),
      db.select().from(orderItems).where(eq(orderItems.orderId, orderId)).orderBy(asc(orderItems.id)),
      db.select().from(settings).where(eq(settings.key, SETTINGS_KEY)),
    ]);
    if (!order) return;
    const site = parseSettings(settingsRow?.value);
    const business = { name: site.businessName, phone: site.phone, address: site.address };
    const data: EmailOrder = {
      id: order.id,
      createdAt: formatDateTime(order.createdAt),
      method: order.method,
      customerName: order.customerName,
      phone: order.phone,
      email: order.email,
      street: order.street,
      area: order.area,
      note: order.note,
      requestedTime: order.requestedTime,
      items: items.map((i) => ({ name: i.productName, variant: i.variantName, quantity: i.quantity, price: i.unitPrice })),
      subtotal: order.subtotal,
      deliveryFee: order.deliveryFee,
      total: order.total,
    };

    const resend = new Resend(apiKey);
    const jobs: Promise<unknown>[] = [];
    const staff = parseEmailList(site.notifyEmails);

    if (staff.length) {
      const adminUrl = `${siteUrl()}/admin`;
      jobs.push(
        send(resend, `order-${order.publicId}-staff`, {
          from: FROM,
          to: staff,
          replyTo: order.email ?? undefined,
          subject: `Nová objednávka #${order.id} · ${order.method === "delivery" ? order.area : "osobní odběr"} · ${order.total} Kč`,
          html: await render(NewOrderEmail({ order: data, business, adminUrl })),
          text: newOrderText(data, adminUrl),
        }),
      );
    }

    if (order.email) {
      const statusUrl = `${siteUrl()}/objednavka/${order.publicId}`;
      jobs.push(
        send(resend, `order-${order.publicId}-customer`, {
          from: FROM,
          to: order.email,
          replyTo: site.email || undefined,
          subject: `Potvrzení objednávky #${order.id} – ${site.businessName}`,
          html: await render(OrderConfirmationEmail({ order: data, business, statusUrl })),
          text: confirmationText(data, business, statusUrl),
        }),
      );
    }

    await Promise.all(jobs);
  } catch (err) {
    console.error("Order emails failed", orderId, err);
  }
}

async function send(resend: Resend, key: string, payload: Parameters<Resend["emails"]["send"]>[0]) {
  // Idempotency key: a retried send of the same email is not delivered twice.
  const { data, error } = await resend.emails.send(payload, { idempotencyKey: key });
  if (error) console.error(`Resend ${key} failed:`, error.name, error.message);
  else console.info(`Resend ${key} sent:`, data.id);
}
