"use client";

import { useActionState } from "react";
import { FormStatus, submitWithoutReset, Toggle } from "@/components/admin/form-status";
import { ImageInput } from "@/components/admin/image-input";
import type { SiteSettings } from "@/lib/settings";
import { saveSettings } from "../../actions";

export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const [state, action, pending] = useActionState(saveSettings, null);

  return (
    <form onSubmit={submitWithoutReset(action)} className="space-y-6">
      <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
        <h2 className="font-semibold">Objednávky</h2>
        <Toggle
          name="orderingEnabled"
          defaultChecked={settings.orderingEnabled}
          label="Přijímat objednávky přes web"
          hint="Rychlý vypínač je i na obrazovce Objednávky."
        />
        <Text name="pauseMessage" label="Zpráva, když jsou objednávky pozastavené" value={settings.pauseMessage} placeholder="Máme plno, zkuste to prosím později." />
        <Toggle name="deliveryEnabled" defaultChecked={settings.deliveryEnabled} label="Rozvoz" />
        <Toggle name="pickupEnabled" defaultChecked={settings.pickupEnabled} label="Osobní odběr" />
        <label className="block">
          <span className="label">E-maily pro upozornění na nové objednávky</span>
          <textarea
            name="notifyEmails"
            className="input min-h-16"
            defaultValue={settings.notifyEmails}
            placeholder="kuchyne@pizzadelivery.cz, majitel@email.cz"
          />
          <span className="mt-1 block text-xs text-muted">Oddělte čárkou. Každá nová objednávka přijde na všechny adresy.</span>
        </label>
        <label className="block max-w-48">
          <span className="label">Obvyklá doba doručení (min)</span>
          <input name="defaultEtaMinutes" type="number" min={5} max={240} className="input" defaultValue={settings.defaultEtaMinutes} />
          <span className="mt-1 block text-xs text-muted">Zákazník uvidí „Obvykle doručujeme do … minut“.</span>
        </label>
      </section>

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
        <h2 className="font-semibold">Informace na webu</h2>
        <div>
          <span className="label">Velká fotka na úvodní stránce</span>
          <ImageInput name="image" currentUrl={settings.heroImageUrl || null} maxSide={2400} hint="Ideálně širokoúhlá fotka (na šířku), text se zobrazí vlevo." />
        </div>
        <Text name="announcement" label="Oznámení nahoře na webu (nechte prázdné = skryto)" value={settings.announcement} placeholder="např. Tento týden rozvoz do 22:00!" />
        <Text name="deliveryInfo" label="Text o rozvozu" value={settings.deliveryInfo} />
        <label className="block">
          <span className="label">Úvodní text na stránce Restaurace</span>
          <textarea name="restaurantIntro" className="input min-h-16" defaultValue={settings.restaurantIntro} />
        </label>
        <label className="block">
          <span className="label">Otevírací doba restaurace</span>
          <textarea
            name="restaurantHours"
            className="input min-h-24"
            defaultValue={settings.restaurantHours}
            placeholder={"Po–Pá 15:00–22:00\nSo–Ne 11:00–22:00\nZavírací doba je orientační."}
          />
          <span className="mt-1 block text-xs text-muted">Každý řádek se na webu zobrazí na samostatném řádku.</span>
        </label>
      </section>

      <section className="space-y-4 rounded-2xl border border-line bg-surface p-5">
        <h2 className="font-semibold">Kontakt</h2>
        <div className="grid items-end gap-4 sm:grid-cols-2">
          <Text name="businessName" label="Název" value={settings.businessName} />
          <Text name="phone" label="Telefon" value={settings.phone} />
          <Text name="email" label="E-mail" value={settings.email} />
          <Text name="address" label="Adresa provozovny" value={settings.address} />
          <Text name="facebookUrl" label="Facebook (URL)" value={settings.facebookUrl} />
          <Text name="instagramUrl" label="Instagram (URL)" value={settings.instagramUrl} />
          <Text name="mapyUrl" label="Odkaz na Mapy.com" value={settings.mapyUrl} />
        </div>
        <Text name="operator" label="Provozovatel (jméno, IČO)" value={settings.operator} />
      </section>

      <div className="sticky bottom-0 -mx-4 flex items-center gap-3 border-t border-line bg-white/95 px-4 py-4 backdrop-blur">
        <button className="btn-primary px-8" disabled={pending}>
          {pending ? "Ukládám…" : "Uložit nastavení"}
        </button>
        <FormStatus state={state} />
      </div>
    </form>
  );
}

function Text({ name, label, value, placeholder }: { name: string; label: string; value: string; placeholder?: string }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <input name={name} className="input" defaultValue={value} placeholder={placeholder} />
    </label>
  );
}
