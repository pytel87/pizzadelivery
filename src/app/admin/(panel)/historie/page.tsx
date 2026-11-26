import { connection } from "next/server";
import { getOrderHistory } from "@/lib/admin-orders";
import { formatPrice, formatTime } from "@/lib/format";
import { pragueNow } from "@/lib/hours";

// Admin screens show live data and are never prerendered.
export const instant = false;

const STATUS_LABEL = { new: "Nová", accepted: "V přípravě", completed: "Vyřízeno", cancelled: "Zrušeno" };

export default async function HistoryPage({ searchParams }: PageProps<"/admin/historie">) {
  await connection();
  const { datum } = await searchParams;
  const today = pragueNow().date;
  const date = typeof datum === "string" && /^\d{4}-\d{2}-\d{2}$/.test(datum) ? datum : today;
  const orders = await getOrderHistory(date);
  const completed = orders.filter((o) => o.status === "completed");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end gap-4">
        <h1 className="display mr-auto text-5xl">Historie</h1>
        <form className="flex items-end gap-2">
          <label>
            <span className="label">Den</span>
            <input type="date" name="datum" defaultValue={date} max={today} className="input" />
          </label>
          <button className="btn-ghost">Zobrazit</button>
        </form>
      </div>
      <p className="text-sm text-muted">
        {orders.length} objednávek · vyřízeno {completed.length} za {formatPrice(completed.reduce((s, o) => s + o.total, 0))}
      </p>
      {orders.length === 0 ? (
        <p className="text-muted">Tento den žádné objednávky.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-muted">
              <tr>
                <th className="p-3 font-medium">#</th>
                <th className="p-3 font-medium">Čas</th>
                <th className="p-3 font-medium">Zákazník</th>
                <th className="p-3 font-medium">Položky</th>
                <th className="p-3 font-medium">Stav</th>
                <th className="p-3 text-right font-medium">Celkem</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} className="border-b border-line/50 align-top last:border-0">
                  <td className="p-3 font-semibold">{o.id}</td>
                  <td className="p-3 whitespace-nowrap">{formatTime(new Date(o.createdAt))}</td>
                  <td className="p-3">
                    {o.customerName}
                    <span className="block text-xs text-muted">
                      {o.phone} · {o.method === "delivery" ? `${o.street}, ${o.area}` : "osobní odběr"}
                    </span>
                  </td>
                  <td className="p-3 text-muted">
                    {o.items.map((i) => `${i.quantity}× ${i.name}${i.variant ? ` (${i.variant})` : ""}`).join(", ")}
                  </td>
                  <td className="p-3 whitespace-nowrap">{STATUS_LABEL[o.status]}</td>
                  <td className="p-3 text-right whitespace-nowrap">{formatPrice(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
