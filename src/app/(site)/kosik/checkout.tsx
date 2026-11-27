"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { type HoursProps, statusText, useOrderingStatus } from "@/components/open-status";
import { cart, useCart, useHydrated } from "@/lib/cart-store";
import { formatPrice, telHref } from "@/lib/format";
import { submitOrder } from "./actions";

type Area = { id: number; name: string; minOrder: number; fee: number };

type Props = HoursProps & {
  areas: Area[];
  deliveryEnabled: boolean;
  pickupEnabled: boolean;
  address: string;
  phone: string;
};

const CUSTOMER_KEY = "pd-customer-v1";
type Customer = { name: string; phone: string; email: string; street: string; area: string };
const emptyCustomer: Customer = { name: "", phone: "", email: "", street: "", area: "" };

function loadCustomer(): Customer {
  try {
    return { ...emptyCustomer, ...JSON.parse(localStorage.getItem(CUSTOMER_KEY) ?? "{}") };
  } catch {
    return emptyCustomer;
  }
}

export function Checkout(props: Props) {
  const hydrated = useHydrated();
  const { items, subtotal } = useCart();
  const status = useOrderingStatus(props);
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const [method, setMethod] = useState<"delivery" | "pickup">(props.deliveryEnabled ? "delivery" : "pickup");
  // The form only renders after hydration (see below), so reading localStorage
  // in the initializer cannot cause a hydration mismatch.
  const [customer, setCustomer] = useState<Customer>(() =>
    typeof window === "undefined" ? emptyCustomer : loadCustomer(),
  );
  const [note, setNote] = useState("");
  const [time, setTime] = useState("asap");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [terms, setTerms] = useState(false);
  const [website, setWebsite] = useState("");
  const startedAt = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  const area = props.areas.find((a) => a.name === customer.area);
  const deliveryFee = method === "delivery" && area ? area.fee : 0;
  const minOrder = method === "delivery" && area ? area.minOrder : 0;
  const belowMinimum = subtotal < minOrder;
  const needsAge = items.some((i) => i.ageRestricted);
  const canOrder = status?.state === "open" || status?.state === "preorder";
  const slots = status && "slots" in status ? status.slots : [];
  // Villages without a minimum (Rakovník) first, the rest alphabetically in Czech order.
  const sortedAreas = [...props.areas].sort(
    (a, b) => Number(a.minOrder > 0) - Number(b.minOrder > 0) || a.name.localeCompare(b.name, "cs"),
  );
  // Fall back when the chosen time is no longer possible (e.g. "ASAP" before
  // opening, or a slot that has passed while the page was open).
  const selectedTime =
    (time === "asap" && status?.state === "open") || slots.includes(time)
      ? time
      : status?.state === "open"
        ? "asap"
        : (slots[0] ?? "asap");

  function update<K extends keyof Customer>(key: K, value: Customer[K]) {
    setCustomer((c) => ({ ...c, [key]: value }));
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});
    startTransition(async () => {
      const result = await submitOrder({
        items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        method,
        ...customer,
        note,
        time: selectedTime,
        ageConfirmed,
        termsAccepted: terms,
        website,
        startedAt: startedAt.current,
      });
      if (!result.ok) {
        setError(result.error);
        setFieldErrors(result.fieldErrors ?? {});
        return;
      }
      try {
        localStorage.setItem(CUSTOMER_KEY, JSON.stringify(customer));
      } catch {}
      cart.clear();
      router.push(`/objednavka/${result.publicId}`);
    });
  }

  if (!hydrated) {
    return <div className="h-64 animate-pulse rounded-2xl bg-surface" />;
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-surface p-10 text-center">
        <p className="text-lg">Košík je zatím prázdný.</p>
        <Link href="/objednej-si" className="btn-primary mt-6">
          Vybrat jídlo
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid items-start gap-8 lg:grid-cols-[1fr_400px]" noValidate>
      <div className="space-y-8">
        <section className="rounded-2xl border border-line bg-surface">
          <ul className="divide-y divide-line">
            {items.map((item) => (
              <li key={item.variantId} className="flex items-center gap-3 p-3 sm:p-4">
                <div className="relative size-14 shrink-0 overflow-hidden rounded-lg bg-black">
                  {item.imageUrl && <Image src={item.imageUrl} alt="" fill sizes="56px" className="object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{item.name}</p>
                  <p className="text-sm text-muted">
                    {item.variantName && `${item.variantName} · `}
                    {formatPrice(item.price)}
                  </p>
                </div>
                <div className="flex items-center rounded-full border border-line">
                  <button
                    type="button"
                    className="grid size-9 place-items-center text-lg hover:text-accent"
                    onClick={() => cart.setQuantity(item.variantId, item.quantity - 1)}
                    aria-label="Odebrat kus"
                  >
                    −
                  </button>
                  <span className="w-6 text-center font-semibold">{item.quantity}</span>
                  <button
                    type="button"
                    className="grid size-9 place-items-center text-lg hover:text-accent"
                    onClick={() => cart.setQuantity(item.variantId, item.quantity + 1)}
                    aria-label="Přidat kus"
                  >
                    +
                  </button>
                </div>
                <p className="hidden w-20 text-right font-semibold sm:block">{formatPrice(item.price * item.quantity)}</p>
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-line p-4">
            <Link href="/objednej-si" className="text-sm font-semibold text-accent hover:underline">
              ← Přidat další jídlo
            </Link>
            <span className="font-semibold">{formatPrice(subtotal)}</span>
          </div>
        </section>

        <section className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-6">
          <h2 className="display text-3xl">Způsob převzetí</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {props.deliveryEnabled && (
              <MethodOption checked={method === "delivery"} onChange={() => setMethod("delivery")} title="Rozvoz" text="Přivezeme až k vám" />
            )}
            {props.pickupEnabled && (
              <MethodOption checked={method === "pickup"} onChange={() => setMethod("pickup")} title="Osobní odběr" text={props.address} />
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Jméno a příjmení" error={fieldErrors.name}>
              <input className="input" autoComplete="name" value={customer.name} onChange={(e) => update("name", e.target.value)} required />
            </Field>
            <Field label="Telefon" error={fieldErrors.phone}>
              <input className="input" type="tel" autoComplete="tel" inputMode="tel" placeholder="777 123 456" value={customer.phone} onChange={(e) => update("phone", e.target.value)} required />
            </Field>
            {method === "delivery" && (
              <>
                <Field label="Ulice a číslo domu" error={fieldErrors.street}>
                  <input className="input" autoComplete="street-address" value={customer.street} onChange={(e) => update("street", e.target.value)} required />
                </Field>
                <Field label="Obec" error={fieldErrors.area}>
                  <select className="input" value={customer.area} onChange={(e) => update("area", e.target.value)} required>
                    <option value="">Vyberte obec…</option>
                    {sortedAreas.map((a) => (
                      <option key={a.id} value={a.name}>
                        {a.name}
                        {a.minOrder > 0 ? ` (min. ${a.minOrder} Kč)` : ""}
                      </option>
                    ))}
                  </select>
                </Field>
              </>
            )}
            <Field label="E-mail" error={fieldErrors.email}>
              <input className="input" type="email" autoComplete="email" inputMode="email" value={customer.email} onChange={(e) => update("email", e.target.value)} required />
              <span className="mt-1 block text-xs text-muted">Pošleme vám potvrzení objednávky.</span>
            </Field>
            <Field label={method === "delivery" ? "Čas doručení" : "Čas vyzvednutí"} error={fieldErrors.time}>
              <select className="input" value={canOrder ? selectedTime : ""} onChange={(e) => setTime(e.target.value)} disabled={!canOrder}>
                {!canOrder && <option value="">Mimo otevírací dobu</option>}
                {status?.state === "open" && <option value="asap">Co nejdříve</option>}
                {slots.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
              {canOrder && slots.length > 0 && (
                <span className="mt-1 block text-xs text-muted">
                  {status?.state === "open" ? "Nebo si vyberte konkrétní čas dnes." : "Otevíráme později, vyberte čas."}
                </span>
              )}
            </Field>
            <div className="sm:col-span-2">
              <Field label="Poznámka (zvonek, patro, extra ingredience…)">
                <textarea className="input min-h-20" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
            </div>
          </div>
          {/* Honeypot: invisible to people, bots tend to fill it in. */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} className="hidden" aria-hidden />
        </section>
      </div>

      <aside className="space-y-4 rounded-2xl border border-line bg-surface p-4 sm:p-6 lg:sticky lg:top-24">
        <h2 className="display text-3xl">Shrnutí</h2>
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Jídlo</dt>
            <dd>{formatPrice(subtotal)}</dd>
          </div>
          {method === "delivery" && (
            <div className="flex justify-between">
              <dt className="text-muted">Doprava</dt>
              <dd>{deliveryFee > 0 ? formatPrice(deliveryFee) : "zdarma"}</dd>
            </div>
          )}
          <div className="flex justify-between border-t border-line pt-3 text-lg font-bold">
            <dt>Celkem</dt>
            <dd>{formatPrice(subtotal + deliveryFee)}</dd>
          </div>
        </dl>
        <p className="text-xs text-muted">Nic neplatíte online – platí se až při převzetí.</p>

        {belowMinimum && (
          <p className="rounded-lg bg-warn/10 p-3 text-sm text-warn">
            Do obce {area?.name} vozíme od {formatPrice(minOrder)}. Chybí {formatPrice(minOrder - subtotal)}.
          </p>
        )}

        {needsAge && (
          <label className="flex gap-3 text-sm">
            <input type="checkbox" className="mt-0.5 size-4 accent-accent" checked={ageConfirmed} onChange={(e) => setAgeConfirmed(e.target.checked)} />
            <span>Potvrzuji, že mi je alespoň 18 let (košík obsahuje alkohol).</span>
          </label>
        )}
        <label className="flex gap-3 text-sm">
          <input type="checkbox" className="mt-0.5 size-4 accent-accent" checked={terms} onChange={(e) => setTerms(e.target.checked)} />
          <span>
            Souhlasím s{" "}
            <Link href="/obchodni-podminky" target="_blank" className="underline">
              obchodními podmínkami
            </Link>
            .
          </span>
        </label>
        {fieldErrors.termsAccepted && <p className="text-sm text-accent">{fieldErrors.termsAccepted}</p>}

        {status && !canOrder && (
          <p className="rounded-lg bg-surface-2 p-3 text-sm text-muted">
            {statusText(status)} Objednat můžete také telefonicky na{" "}
            <a href={telHref(props.phone)} className="font-semibold text-fg underline">
              {props.phone}
            </a>
            .
          </p>
        )}
        {error && (
          <p role="alert" className="rounded-lg bg-accent/10 p-3 text-sm text-accent">
            {error}
          </p>
        )}

        <button type="submit" className="btn-primary w-full py-3.5 text-base" disabled={pending || !canOrder || belowMinimum || !terms}>
          {pending ? "Odesílám…" : `Objednat za ${formatPrice(subtotal + deliveryFee)}`}
        </button>
      </aside>
    </form>
  );
}

function MethodOption(props: { checked: boolean; onChange: () => void; title: string; text: string }) {
  return (
    <label
      className={`flex cursor-pointer gap-3 rounded-xl border p-4 transition-colors ${
        props.checked ? "border-accent bg-accent/10" : "border-line hover:border-muted"
      }`}
    >
      <input type="radio" className="mt-1 accent-accent" checked={props.checked} onChange={props.onChange} />
      <span>
        <span className="block font-semibold">{props.title}</span>
        <span className="text-sm text-muted">{props.text}</span>
      </span>
    </label>
  );
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {error && <span className="mt-1 block text-sm text-accent">{error}</span>}
    </label>
  );
}
