import {
  Body,
  Button,
  Column,
  Container,
  Head,
  Hr,
  Html,
  Link,
  Preview,
  Row,
  Section,
  Text,
} from "@react-email/components";
import type { CSSProperties, ReactNode } from "react";

// Plain data so the templates can be rendered anywhere (server, preview script).
export type EmailOrder = {
  id: number;
  createdAt: string; // already formatted, e.g. "26. 11. 19:42"
  method: "delivery" | "pickup";
  customerName: string;
  phone: string;
  email: string | null;
  street: string | null;
  area: string | null;
  note: string | null;
  requestedTime: string | null;
  items: { name: string; variant: string; quantity: number; price: number }[];
  subtotal: number;
  deliveryFee: number;
  total: number;
};

export type EmailBusiness = {
  name: string;
  phone: string;
  address: string;
};

// The four colours of the printed menu, as on the website under the header.
const stripe = ["#bd1620", "#f8b133", "#00963f", "#0087c9"];

const colors = {
  ink: "#0e0d0c",
  accent: "#bd1620",
  muted: "#6b645c",
  line: "#e7e1d8",
  paper: "#faf7f2",
  note: "#fff4d6",
};

const price = (n: number) => `${n.toLocaleString("cs-CZ")} Kč`;

// "777123456" -> "777 123 456", "+420777123456" -> "+420 777 123 456"
const phone = (p: string) =>
  p.replace(/^(\+\d{3})?(\d{3})(\d{3})(\d{3})$/, (_, cc, a, b, c) => [cc, a, b, c].filter(Boolean).join(" "));

function Layout({ preview, business, children }: { preview: string; business: EmailBusiness; children: ReactNode }) {
  return (
    <Html lang="cs">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: colors.paper, fontFamily: "Helvetica, Arial, sans-serif", margin: 0, padding: "24px 0" }}>
        <Container style={{ maxWidth: 560, backgroundColor: "#ffffff", borderRadius: 12, overflow: "hidden", border: `1px solid ${colors.line}` }}>
          <Section style={{ backgroundColor: colors.ink, padding: "22px 28px" }}>
            <Text
              style={{ margin: 0, color: "#ffffff", fontSize: 20, fontWeight: 800, letterSpacing: 1, textTransform: "uppercase" }}
            >
              {business.name}
            </Text>
          </Section>
          <Row>
            {stripe.map((color) => (
              <Column key={color} style={{ backgroundColor: color, height: 5, fontSize: 0, lineHeight: "5px" }}>
                &nbsp;
              </Column>
            ))}
          </Row>
          <Section style={{ padding: "8px 28px 24px" }}>{children}</Section>
          <Section style={{ backgroundColor: colors.paper, padding: "16px 28px", borderTop: `1px solid ${colors.line}` }}>
            {/* The phone number is in the e-mail body where it is relevant, not repeated here. */}
            <Text style={{ margin: 0, fontSize: 12, color: colors.muted, lineHeight: "18px" }}>
              {business.name} · {business.address}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

function Items({ order, totalLabel = "Celkem k úhradě" }: { order: EmailOrder; totalLabel?: string }) {
  const cell: CSSProperties = { fontSize: 15, padding: "6px 0", color: colors.ink };
  return (
    <Section>
      {order.items.map((item, i) => (
        <Row key={i}>
          <Column style={{ ...cell, width: 36, fontWeight: 700, verticalAlign: "top" }}>{item.quantity}×</Column>
          <Column style={cell}>
            {item.name}
            {item.variant && <span style={{ color: colors.muted }}> · {item.variant}</span>}
          </Column>
          <Column style={{ ...cell, textAlign: "right", whiteSpace: "nowrap", verticalAlign: "top" }}>
            {price(item.price * item.quantity)}
          </Column>
        </Row>
      ))}
      <Hr style={{ borderColor: colors.line, margin: "10px 0" }} />
      {order.deliveryFee > 0 && (
        <Row>
          <Column style={{ fontSize: 14, color: colors.muted }}>Doprava</Column>
          <Column style={{ fontSize: 14, color: colors.muted, textAlign: "right" }}>{price(order.deliveryFee)}</Column>
        </Row>
      )}
      <Row>
        <Column style={{ fontSize: 18, fontWeight: 800, color: colors.ink, paddingTop: 4 }}>{totalLabel}</Column>
        <Column style={{ fontSize: 18, fontWeight: 800, color: colors.ink, textAlign: "right", paddingTop: 4 }}>
          {price(order.total)}
        </Column>
      </Row>
    </Section>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Row>
      <Column style={{ width: 130, fontSize: 13, color: colors.muted, padding: "4px 0", verticalAlign: "top" }}>{label}</Column>
      <Column style={{ fontSize: 15, color: colors.ink, padding: "4px 0" }}>{children}</Column>
    </Row>
  );
}

function Note({ text, label = "POZNÁMKA" }: { text: string; label?: string }) {
  return (
    <Section style={{ backgroundColor: colors.note, borderRadius: 8, padding: "10px 14px", margin: "12px 0" }}>
      <Text style={{ margin: 0, fontSize: 12, color: colors.muted, fontWeight: 700 }}>{label}</Text>
      <Text style={{ margin: 0, fontSize: 15, color: colors.ink, whiteSpace: "pre-wrap" }}>{text}</Text>
    </Section>
  );
}

const button: CSSProperties = {
  backgroundColor: colors.accent,
  color: "#ffffff",
  borderRadius: 999,
  padding: "14px 28px",
  fontWeight: 700,
  fontSize: 15,
  textDecoration: "none",
};

// "Doručíme na 18:30." / "Obvykle doručujeme do 60 minut."
export function expectedTime(o: EmailOrder, etaMinutes: number) {
  const delivery = o.method === "delivery";
  if (o.requestedTime) return `${delivery ? "Doručíme" : "Připravíme"} na ${o.requestedTime}.`;
  return delivery ? `Obvykle doručujeme do ${etaMinutes} minut.` : `Obvykle bývá připraveno do ${etaMinutes} minut.`;
}

const when = (o: EmailOrder) => (o.requestedTime ? `Na ${o.requestedTime}` : "Co nejdříve");
const fullAddress = (o: EmailOrder) => [o.street, o.area].filter(Boolean).join(", ");

// --- Kitchen / staff notification ---------------------------------------------

export function NewOrderEmail({ order, business, adminUrl }: { order: EmailOrder; business: EmailBusiness; adminUrl: string }) {
  const delivery = order.method === "delivery";
  const address = fullAddress(order);
  return (
    <Layout business={business} preview={`${order.customerName} · ${delivery ? address : "osobní odběr"} · ${price(order.total)}`}>
      <Text style={{ fontSize: 13, color: colors.muted, margin: "16px 0 0" }}>Nová objednávka · {order.createdAt}</Text>
      <Text style={{ fontSize: 34, fontWeight: 800, color: colors.ink, margin: "0 0 4px" }}>#{order.id}</Text>
      <Text style={{ margin: "0 0 16px", fontSize: 16, fontWeight: 700, color: delivery ? colors.accent : "#2f8f5b" }}>
        {delivery ? "ROZVOZ" : "OSOBNÍ ODBĚR"} · {when(order).toUpperCase()}
      </Text>

      <Section style={{ border: `1px solid ${colors.line}`, borderRadius: 10, padding: "10px 16px" }}>
        <Detail label="Zákazník">{order.customerName}</Detail>
        <Detail label="Telefon">
          <Link href={`tel:${order.phone}`} style={{ color: colors.accent, fontWeight: 700 }}>
            {phone(order.phone)}
          </Link>
        </Detail>
        {delivery && (
          <Detail label="Adresa">
            <Link href={`https://mapy.com/?q=${encodeURIComponent(address)}`} style={{ color: colors.ink }}>
              {address}
            </Link>
          </Detail>
        )}
        {order.email && <Detail label="E-mail">{order.email}</Detail>}
      </Section>

      {order.note && <Note text={order.note} />}

      <Text style={{ fontSize: 13, color: colors.muted, fontWeight: 700, margin: "20px 0 4px" }}>OBJEDNÁVKA</Text>
      <Items order={order} />

      <Section style={{ textAlign: "center", marginTop: 24 }}>
        <Button href={adminUrl} style={button}>
          Potvrdit v administraci
        </Button>
      </Section>
    </Layout>
  );
}

// --- Customer confirmation --------------------------------------------------

export function OrderConfirmationEmail({
  order,
  business,
  statusUrl,
  etaMinutes,
}: {
  order: EmailOrder;
  business: EmailBusiness;
  statusUrl: string;
  etaMinutes: number;
}) {
  const delivery = order.method === "delivery";
  return (
    <Layout business={business} preview={`Objednávka #${order.id} · ${price(order.total)} · ${expectedTime(order, etaMinutes)}`}>
      <Text style={{ fontSize: 26, fontWeight: 800, color: colors.ink, margin: "20px 0 8px" }}>
        Děkujeme za objednávku!
      </Text>
      <Text style={{ fontSize: 15, color: colors.ink, lineHeight: "22px", margin: "0 0 16px" }}>
        Dobrý den, vaši objednávku <strong>#{order.id}</strong> jsme přijali. {expectedTime(order, etaMinutes)} Kdyby ji
        nebylo možné vyřídit, dáme vám vědět e-mailem.
      </Text>

      <Section style={{ textAlign: "center", margin: "8px 0 20px" }}>
        <Button href={statusUrl} style={button}>
          Zobrazit objednávku
        </Button>
      </Section>

      <Section style={{ border: `1px solid ${colors.line}`, borderRadius: 10, padding: "10px 16px" }}>
        <Detail label={delivery ? "Doručíme na" : "Vyzvednutí"}>{delivery ? fullAddress(order) : business.address}</Detail>
        <Detail label="Čas">{when(order)}</Detail>
        <Detail label="Telefon">{phone(order.phone)}</Detail>
      </Section>

      {order.note && <Note text={order.note} />}

      <Text style={{ fontSize: 13, color: colors.muted, fontWeight: 700, margin: "20px 0 4px" }}>VAŠE OBJEDNÁVKA</Text>
      <Items order={order} />

      <Text style={{ fontSize: 13, color: colors.muted, lineHeight: "20px", margin: "20px 0 0" }}>
        Platíte až při převzetí. Potřebujete objednávku změnit nebo zrušit? Zavolejte nám na{" "}
        <Link href={`tel:${business.phone.replace(/[^\d+]/g, "")}`} style={{ color: colors.accent }}>
          {business.phone}
        </Link>
        .
      </Text>
    </Layout>
  );
}

// --- Plain-text versions (shown by clients that do not render HTML) ----------

function itemsText(order: EmailOrder, totalLabel = "CELKEM K ÚHRADĚ") {
  const lines = order.items.map(
    (i) => `${i.quantity}× ${i.name}${i.variant ? ` (${i.variant})` : ""} – ${price(i.price * i.quantity)}`,
  );
  if (order.deliveryFee > 0) lines.push(`Doprava – ${price(order.deliveryFee)}`);
  lines.push("", `${totalLabel}: ${price(order.total)}`);
  return lines.join("\n");
}

export function newOrderText(order: EmailOrder, adminUrl: string) {
  const delivery = order.method === "delivery";
  return [
    `NOVÁ OBJEDNÁVKA #${order.id} (${order.createdAt})`,
    `${delivery ? "ROZVOZ" : "OSOBNÍ ODBĚR"} · ${when(order)}`,
    "",
    `Zákazník: ${order.customerName}`,
    `Telefon: ${phone(order.phone)}`,
    delivery ? `Adresa: ${fullAddress(order)}` : null,
    order.email ? `E-mail: ${order.email}` : null,
    order.note ? `\nPOZNÁMKA: ${order.note}` : null,
    "",
    itemsText(order),
    "",
    `Potvrdit: ${adminUrl}`,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

export function confirmationText(order: EmailOrder, business: EmailBusiness, statusUrl: string, etaMinutes: number) {
  const delivery = order.method === "delivery";
  return [
    "Děkujeme za objednávku!",
    "",
    `Vaši objednávku #${order.id} jsme přijali. ${expectedTime(order, etaMinutes)} Kdyby ji nebylo možné vyřídit, dáme vám vědět e-mailem.`,
    "",
    `Objednávka online: ${statusUrl}`,
    "",
    `${delivery ? "Doručíme na" : "Vyzvednutí"}: ${delivery ? fullAddress(order) : business.address}`,
    `Čas: ${when(order)}`,
    order.note ? `Poznámka: ${order.note}` : null,
    "",
    itemsText(order),
    "",
    `Platíte až při převzetí. Změna nebo zrušení: ${business.phone}`,
    "",
    `${business.name}, ${business.address}`,
  ]
    .filter((l) => l !== null)
    .join("\n");
}

// --- Customer: order declined by the restaurant -------------------------------

// "declined": never accepted; "cancelled": accepted first, then cancelled (e.g. the customer called).
export const declineCopy = (orderId: number, cancelled: boolean) =>
  cancelled
    ? { title: `Objednávka #${orderId} byla zrušena`, text: "Dobrý den, vaše objednávka byla zrušena.", list: "ZRUŠENÁ OBJEDNÁVKA" }
    : {
        title: `Objednávku #${orderId} nemůžeme přijmout`,
        text: "Dobrý den, je nám líto, ale vaši objednávku tentokrát nemůžeme přijmout.",
        list: "ODMÍTNUTÁ OBJEDNÁVKA",
      };

export function OrderDeclinedEmail({
  order,
  business,
  reason,
  cancelled = false,
}: {
  order: EmailOrder;
  business: EmailBusiness;
  reason: string | null;
  cancelled?: boolean;
}) {
  const copy = declineCopy(order.id, cancelled);
  return (
    <Layout business={business} preview={copy.title}>
      <Text style={{ fontSize: 26, fontWeight: 800, color: colors.ink, margin: "20px 0 8px" }}>{copy.title}</Text>
      <Text style={{ fontSize: 15, color: colors.ink, lineHeight: "22px", margin: "0 0 16px" }}>{copy.text}</Text>
      {reason && <Note text={reason} label="DŮVOD" />}
      <Text style={{ fontSize: 13, color: colors.muted, fontWeight: 700, margin: "20px 0 4px" }}>{copy.list}</Text>
      <Items order={order} totalLabel="Celkem" />
      <Text style={{ fontSize: 14, color: colors.ink, lineHeight: "21px", margin: "20px 0 0" }}>
        Nic jste neplatili, není tedy potřeba nic vracet. Pokud máte dotaz nebo chcete objednat jinak, zavolejte nám na{" "}
        <Link href={`tel:${business.phone.replace(/[^\d+]/g, "")}`} style={{ color: colors.accent }}>
          {business.phone}
        </Link>
        .
      </Text>
    </Layout>
  );
}

export function declinedText(order: EmailOrder, business: EmailBusiness, reason: string | null, cancelled = false) {
  const copy = declineCopy(order.id, cancelled);
  return [
    copy.title,
    "",
    copy.text,
    reason ? `\nDůvod: ${reason}` : null,
    "",
    itemsText(order, "CELKEM"),
    "",
    `Nic jste neplatili, není tedy potřeba nic vracet. Dotazy: ${business.phone}`,
    "",
    `${business.name}, ${business.address}`,
  ]
    .filter((l) => l !== null)
    .join("\n");
}
