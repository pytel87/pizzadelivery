import { asc } from "drizzle-orm";
import { db } from "@/db";
import { deliveryAreas } from "@/db/schema";
import { AreaRow, NewAreaForm } from "./area-forms";

// Admin screens show live data and are never prerendered.
export const instant = false;

export default async function DeliveryPage() {
  const areas = await db.select().from(deliveryAreas).orderBy(asc(deliveryAreas.sortOrder), asc(deliveryAreas.name));
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="display text-5xl">Rozvoz</h1>
      <p className="text-sm text-muted">
        Obce, do kterých vozíte. Zákazník si obec vybírá v košíku a web pohlídá minimální objednávku. Poplatek za
        dopravu nechte 0, pokud vozíte zdarma.
      </p>
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="grid grid-cols-[1fr_120px_120px_72px] gap-2 border-b border-line px-3 py-2 text-xs text-muted">
          <span>Obec</span>
          <span>Min. objednávka</span>
          <span>Doprava</span>
          <span />
        </div>
        {areas.map((a) => (
          <AreaRow key={a.id} area={a} />
        ))}
      </div>
      <NewAreaForm nextSortOrder={(areas.at(-1)?.sortOrder ?? 0) + 1} />
    </div>
  );
}
