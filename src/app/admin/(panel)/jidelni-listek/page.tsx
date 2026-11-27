import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { parseSettings, SETTINGS_KEY } from "@/lib/settings";
import { MenuCardManager } from "./menu-card-manager";

// Admin screens show live data and are never prerendered.
export const instant = false;

export default async function MenuCardPage() {
  const [row] = await db.select().from(settings).where(eq(settings.key, SETTINGS_KEY));
  const { menuImages } = parseSettings(row?.value);
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <h1 className="display text-5xl">Jídelní lístek</h1>
      <p className="text-sm text-muted">
        Obrázky tištěného jídelního lístku restaurace pro stránku{" "}
        <a href="/restaurace" target="_blank" className="underline">
          Restaurace
        </a>
        . Můžete nahrát více obrázků (např. vnitřní a vnější stranu) a seřadit je. Online objednávky se řídí sekcí
        Jídla, tento lístek je jen pro informaci.
      </p>
      <MenuCardManager images={menuImages} />
    </div>
  );
}
