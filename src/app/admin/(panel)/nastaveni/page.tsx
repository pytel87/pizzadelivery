import { eq } from "drizzle-orm";
import { db } from "@/db";
import { settings } from "@/db/schema";
import { parseSettings, SETTINGS_KEY } from "@/lib/settings";
import { SettingsForm } from "./settings-form";

// Admin screens show live data and are never prerendered.
export const instant = false;

export default async function SettingsPage() {
  const [row] = await db.select().from(settings).where(eq(settings.key, SETTINGS_KEY));
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="display text-5xl">Nastavení</h1>
      <SettingsForm settings={parseSettings(row?.value)} />
    </div>
  );
}
