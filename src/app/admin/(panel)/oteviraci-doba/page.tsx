import { connection } from "next/server";
import { asc, gte } from "drizzle-orm";
import { db } from "@/db";
import { openingHours, specialDays } from "@/db/schema";
import { pragueNow } from "@/lib/hours";
import { HoursForm, SpecialDayForm, SpecialDayList } from "./hours-forms";

// Admin screens show live data and are never prerendered.
export const instant = false;

export default async function HoursPage() {
  await connection();
  const today = pragueNow().date;
  const [hours, special] = await Promise.all([
    db.select().from(openingHours).orderBy(asc(openingHours.weekday)),
    db.select().from(specialDays).where(gte(specialDays.date, today)).orderBy(asc(specialDays.date)),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-10">
      <section className="space-y-4">
        <h1 className="display text-5xl">Otevírací doba</h1>
        <p className="text-sm text-muted">
          Časy pro příjem objednávek a rozvoz. Mimo tuto dobu web objednávky nepřijme (kromě objednávek předem na
          konkrétní čas v daný den). Otevírací dobu restaurace upravíte v Nastavení.
        </p>
        <HoursForm hours={hours} />
      </section>

      <section className="space-y-4">
        <h2 className="display text-4xl">Svátky, dovolená, výjimky</h2>
        <p className="text-sm text-muted">Výjimka přepíše běžnou otevírací dobu pro konkrétní den. Zákazníci ji uvidí na webu.</p>
        <SpecialDayList days={special} />
        <SpecialDayForm today={today} />
      </section>
    </div>
  );
}
