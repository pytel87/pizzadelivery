import "server-only";
import { render } from "@react-email/components";
import { asc, eq } from "drizzle-orm";
import { Resend } from "resend";
import { db } from "@/db";
import { orderItems, orders, settings } from "@/db/schema";
import {
  declineCopy,
  declinedText,
  confirmationText,
  newOrderText,
  NewOrderEmail,
  OrderDeclinedEmail,
  OrderConfirmationEmail,
  type EmailOrder,
} from "@/emails/order-emails";
import { formatDateTime } from "./format";
import { parseSettings, parseEmailList, SETTINGS_KEY } from "./settings";
import { SITE_URL } from "./site-url";

// The sender must be on a domain verified in Resend. Without one, Resend's
// test sender only delivers to the address the Resend account belongs to.
const FROM = process.env.EMAIL_FROM ?? "Delivery Pizza & Grill Rakovník <onboarding@resend.dev>";


async function loadOrder(orderId: number) {
  const [[order], items, [settingsRow]] = await Promise.all([
    db.select().from(orders).where(eq(orders.id, orderId)),
    db.select().from(orderItems).where(eq(orderItems.orderId, orderId)).orderBy(asc(orderItems.id)),
    db.select().from(settings).where(eq(settings.key, SETTINGS_KEY)),
  ]);
  if (!order) return null;
  const site = parseSettings(settingsRow?.value);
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
  return { order, site, data, business: { name: site.businessName, phone: site.phone, address: site.address } };
}

function client() {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey?.startsWith("re_")) {
    console.warn("RESEND_API_KEY missing or invalid, skipping e-mail");
    return null;
  }
  return new Resend(apiKey);
}

// Sends the kitchen notification and the customer confirmation. Never throws:
// an email problem must not affect the order, which is already saved.
export async function sendNewOrderEmails(orderId: number) {
  const resend = client();
  if (!resend) return;
  try {
    const loaded = await loadOrder(orderId);
    if (!loaded) return;
    const { order, site, data, business } = loaded;
    const jobs: Promise<unknown>[] = [];
    const staff = parseEmailList(site.notifyEmails);

    if (staff.length) {
      const adminUrl = `${SITE_URL}/admin`;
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
      const statusUrl = `${SITE_URL}/objednavka/${order.publicId}`;
      const etaMinutes = site.defaultEtaMinutes;
      jobs.push(
        send(resend, `order-${order.publicId}-customer`, {
          from: FROM,
          to: order.email,
          replyTo: site.email || undefined,
          subject: `Potvrzení objednávky #${order.id} – ${site.businessName}`,
          html: await render(OrderConfirmationEmail({ order: data, business, statusUrl, etaMinutes })),
          text: confirmationText(data, business, statusUrl, etaMinutes),
        }),
      );
    }

    await Promise.all(jobs);
  } catch (err) {
    console.error("Order emails failed", orderId, err);
  }
}

// Tells the customer their order was declined (or, if it had been accepted, cancelled),
// with the reason entered in admin. Never throws.
export async function sendOrderDeclinedEmail(orderId: number) {
  const resend = client();
  if (!resend) return;
  try {
    const loaded = await loadOrder(orderId);
    const to = loaded?.order.email;
    if (!loaded || !to) return;
    const { order, site, data, business } = loaded;
    const cancelled = order.acceptedAt != null;
    await send(resend, `order-${order.publicId}-${cancelled ? "cancelled" : "declined"}`, {
      from: FROM,
      to,
      replyTo: site.email || undefined,
      subject: `${declineCopy(order.id, cancelled).title} – ${site.businessName}`,
      html: await render(OrderDeclinedEmail({ order: data, business, reason: order.cancelReason, cancelled })),
      text: declinedText(data, business, order.cancelReason, cancelled),
    });
  } catch (err) {
    console.error("Decline email failed", orderId, err);
  }
}

async function send(resend: Resend, key: string, payload: Parameters<Resend["emails"]["send"]>[0]) {
  // Idempotency key: a retried send of the same email is not delivered twice.
  const { data, error } = await resend.emails.send(payload, { idempotencyKey: key });
  if (error) console.error(`Resend ${key} failed:`, error.name, error.message);
  else console.info(`Resend ${key} sent:`, data.id);
}
