import type { Metadata } from "next";
import { ALLERGENS } from "@/lib/format";
import { getSiteData } from "@/lib/site-data";

export const metadata: Metadata = {
  title: "Seznam alergenů",
  description: "Alergeny ve všech jídlech Delivery Pizza & Grill Rakovník: pizza, burgery, noky, omáčky a další.",
  alternates: { canonical: "/seznam-alergenu" },
};

export default async function AllergensPage() {
  const { menu } = await getSiteData();

  return (
    <div className="mx-auto max-w-4xl px-4">
      <h1 className="display pt-10 pb-6 text-6xl sm:text-7xl">Seznam alergenů</h1>
      <section className="rounded-3xl border border-line bg-surface p-6 sm:p-8">
        <h2 className="display mb-4 text-3xl">Číselník alergenů</h2>
        <ol className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
          {Object.entries(ALLERGENS).map(([n, name]) => (
            <li key={n}>
              <span className="inline-block w-7 font-semibold text-accent">{n}</span>
              {name}
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-muted">
          Jídla připravujeme v jedné kuchyni, stopové množství dalších alergenů proto nelze vyloučit. Při alergii se
          nás prosím zeptejte.
        </p>
      </section>

      <div className="mt-8 space-y-8">
        {menu.map((c) => (
          <section key={c.id}>
            <h2 className="display mb-2 text-3xl">{c.name}</h2>
            <table className="w-full text-sm">
              <tbody>
                {c.products.map((p) => (
                  <tr key={p.id} className="border-b border-line/60">
                    <td className="py-2">{p.name}</td>
                    <td className="py-2 text-right text-muted">{p.allergens || "–"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </div>
    </div>
  );
}
