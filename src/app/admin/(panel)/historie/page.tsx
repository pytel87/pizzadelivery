import Link from "next/link";
import { connection } from "next/server";
import { getOrderHistory } from "@/lib/admin-orders";
import { formatPrice, formatTime, WEEKDAYS_SHORT } from "@/lib/format";
import { pragueNow } from "@/lib/hours";
import { OrderActions } from "../order-actions";

// Admin screens show live data and are never prerendered.
export const instant = false;

const statusLabel = (o: { status: string; acceptedAt: string | null }) =>
  o.status === "new" ? "Nová" : o.status === "cancelled" ? (o.acceptedAt ? "Zrušeno" : "Odmítnuto") : "Přijato";
const DATE = /^\d{4}-\d{2}-\d{2}$/;

// Date helpers on YYYY-MM-DD strings (calendar days, no time zone involved).
const toDate = (d: string) => new Date(`${d}T12:00:00Z`);
const fromDate = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: string, n: number) => fromDate(new Date(toDate(d).getTime() + n * 86_400_000));
const mondayOf = (d: string) => addDays(d, -((toDate(d).getUTCDay() + 6) % 7));
const firstOfMonth = (d: string) => `${d.slice(0, 7)}-01`;
const shortDate = (d: string) => {
  const [, m, day] = d.split("-").map(Number);
  return `${WEEKDAYS_SHORT[(toDate(d).getUTCDay() + 6) % 7]} ${day}. ${m}.`;
};
const pragueDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Prague" }).format(new Date(iso));

function presets(today: string) {
  const thisMonth = firstOfMonth(today);
  const lastMonthEnd = addDays(thisMonth, -1);
  return [
    { key: "dnes", label: "Dnes", from: today, to: today },
    { key: "vcera", label: "Včera", from: addDays(today, -1), to: addDays(today, -1) },
    { key: "tento-tyden", label: "Tento týden", from: mondayOf(today), to: today },
    { key: "minuly-tyden", label: "Minulý týden", from: addDays(mondayOf(today), -7), to: addDays(mondayOf(today), -1) },
    { key: "tento-mesic", label: "Tento měsíc", from: thisMonth, to: today },
    { key: "minuly-mesic", label: "Minulý měsíc", from: firstOfMonth(lastMonthEnd), to: lastMonthEnd },
  ];
}

export default async function HistoryPage({ searchParams }: PageProps<"/admin/historie">) {
  await connection();
  const params = await searchParams;
  const today = pragueNow().date;
  const options = presets(today);

  // A preset (?obdobi=tento-mesic) or a custom range (?od=…&do=…); default today.
  const od = typeof params.od === "string" && DATE.test(params.od) ? params.od : null;
  const doo = typeof params.do === "string" && DATE.test(params.do) ? params.do : null;
  const preset = od || doo ? null : (options.find((o) => o.key === params.obdobi) ?? options[0]);
  let from = preset?.from ?? od ?? doo ?? today;
  let to = preset?.to ?? doo ?? od ?? today;
  if (from > to) [from, to] = [to, from];

  const orders = await getOrderHistory(from, to);
  const accepted = orders.filter((o) => o.status === "accepted" || o.status === "completed");
  const declined = orders.filter((o) => o.status === "cancelled");
  const revenue = accepted.reduce((s, o) => s + o.total, 0);
  const multiDay = from !== to;

  const days = new Map<string, { count: number; accepted: number; revenue: number }>();
  if (multiDay) {
    for (const o of orders) {
      const day = pragueDay(o.createdAt);
      const d = days.get(day) ?? { count: 0, accepted: 0, revenue: 0 };
      d.count++;
      if (o.status === "accepted" || o.status === "completed") {
        d.accepted++;
        d.revenue += o.total;
      }
      days.set(day, d);
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="display text-5xl">Historie</h1>

      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <nav className="flex flex-wrap gap-1.5" aria-label="Období">
          {options.map((o) => (
            <Link
              key={o.key}
              href={`/admin/historie?obdobi=${o.key}`}
              aria-current={preset?.key === o.key ? "page" : undefined}
              className={`rounded-full px-3 py-1.5 text-sm font-semibold ${
                preset?.key === o.key ? "bg-fg text-bg" : "border border-line text-muted hover:text-fg"
              }`}
            >
              {o.label}
            </Link>
          ))}
        </nav>
        <form className="flex flex-wrap items-end gap-2">
          <label>
            <span className="label">Od</span>
            <input type="date" name="od" defaultValue={from} max={today} className="input py-1.5" />
          </label>
          <label>
            <span className="label">Do</span>
            <input type="date" name="do" defaultValue={to} max={today} className="input py-1.5" />
          </label>
          <button className="btn-ghost py-2">Zobrazit</button>
        </form>
      </div>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Objednávek" value={String(orders.length)} />
        <Stat label="Přijato" value={`${accepted.length} · ${formatPrice(revenue)}`} tone="text-ok" />
        <Stat label="Odmítnuto / zrušeno" value={String(declined.length)} tone={declined.length ? "text-accent" : undefined} />
        <Stat label="Průměrná objednávka" value={accepted.length ? formatPrice(Math.round(revenue / accepted.length)) : "–"} />
      </section>
      <p className="-mt-3 text-xs text-muted">
        {multiDay ? `${shortDate(from)} – ${shortDate(to)}` : shortDate(from)} · tržby počítají jen přijaté objednávky
      </p>

      {multiDay && days.size > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-muted">
              <tr>
                <th className="p-3 font-medium">Den</th>
                <th className="p-3 text-right font-medium">Objednávek</th>
                <th className="p-3 text-right font-medium">Přijato</th>
                <th className="p-3 text-right font-medium">Tržba</th>
              </tr>
            </thead>
            <tbody>
              {[...days.entries()].map(([day, d]) => (
                <tr key={day} className="border-b border-line/50 last:border-0">
                  <td className="p-3">
                    <Link href={`/admin/historie?od=${day}&do=${day}`} className="hover:underline">
                      {shortDate(day)}
                    </Link>
                  </td>
                  <td className="p-3 text-right tabular-nums">{d.count}</td>
                  <td className="p-3 text-right tabular-nums">{d.accepted}</td>
                  <td className="p-3 text-right font-semibold tabular-nums">{formatPrice(d.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {orders.length === 0 ? (
        <p className="text-muted">V tomto období žádné objednávky.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-muted">
              <tr>
                <th className="p-3 font-medium">#</th>
                <th className="p-3 font-medium">{multiDay ? "Kdy" : "Čas"}</th>
                <th className="p-3 font-medium">Zákazník</th>
                <th className="p-3 font-medium">Položky</th>
                <th className="p-3 font-medium">Stav</th>
                <th className="p-3 text-right font-medium">Celkem</th>
                <th className="p-3" />
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-line/50 align-top last:border-0">
                  <td className="p-3 font-semibold">{o.id}</td>
                  <td className="p-3 whitespace-nowrap">
                    {multiDay && <span className="text-muted">{shortDate(pragueDay(o.createdAt))} </span>}
                    {formatTime(new Date(o.createdAt))}
                  </td>
                  <td className="p-3">
                    {o.customerName}
                    <span className="block text-xs text-muted">
                      {o.phone} · {o.method === "delivery" ? `${o.street}, ${o.area}` : "osobní odběr"}
                    </span>
                  </td>
                  <td className="p-3 text-muted">
                    {o.items.map((i) => `${i.quantity}× ${i.name}${i.variant ? ` (${i.variant})` : ""}`).join(", ")}
                  </td>
                  <td className={`p-3 whitespace-nowrap ${o.status === "cancelled" ? "text-accent" : ""}`}>
                    {statusLabel(o)}
                    {o.status === "cancelled" && o.cancelReason && (
                      <span className="block max-w-48 text-xs whitespace-normal text-muted">{o.cancelReason}</span>
                    )}
                  </td>
                  <td className="p-3 text-right whitespace-nowrap">{formatPrice(o.total)}</td>
                  <td className="p-3">
                    <OrderActions id={o.id} status={o.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: string }) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3">
      <p className="text-xs font-semibold text-muted uppercase">{label}</p>
      <p className={`mt-1 text-lg font-extrabold tabular-nums ${tone ?? ""}`}>{value}</p>
    </div>
  );
}
