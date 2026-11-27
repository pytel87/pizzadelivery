import { z } from "zod";

export const siteSettingsSchema = z.object({
  businessName: z.string().default("Delivery Pizza & Grill Rakovník"),
  phone: z.string().default("+420 774 511 101"),
  email: z.string().default(""),
  address: z.string().default("Vysoká 92, 269 01 Rakovník"),
  // Map pin for the address; looked up automatically when the address changes.
  mapLat: z.number().default(50.1063076),
  mapLng: z.number().default(13.7290275),
  // The restaurant's own listing on Mapy.com (reviews, photos), used by the "Otevřít v Mapy.com" button.
  mapyUrl: z.string().default("https://mapy.com/s/dopojabalo"),
  operator: z.string().default("Michal Duda, IČO 02367963"),
  facebookUrl: z.string().default("https://www.facebook.com/Delivery-pizza-106389488111080"),
  instagramUrl: z.string().default(""),
  restaurantHours: z.string().default("Po–Ne 15:00–22:00 (zavírací doba je orientační)"),
  // Welcome text at the top of /restaurace.
  restaurantIntro: z.string().default("Rádi vás přivítáme v naší restauraci s herním místem v přízemí."),
  // Master switch: when false the shop shows `pauseMessage` and refuses orders.
  orderingEnabled: z.boolean().default(true),
  pauseMessage: z.string().default(""),
  // Optional banner shown on top of every page (e.g. "Dnes rozvoz zdarma").
  announcement: z.string().default(""),
  deliveryEnabled: z.boolean().default(true),
  pickupEnabled: z.boolean().default(true),
  deliveryInfo: z
    .string()
    .default("Po Rakovníku vozíme zdarma. Do okolních obcí zdarma při minimální ceně objednávky."),
  defaultEtaMinutes: z.number().int().default(60),
  // Images of the printed restaurant menu shown on /restaurace (Vercel Blob URLs, in order).
  menuImages: z.array(z.string()).default([]),
  // Big photo at the top of the home page (Vercel Blob URL).
  heroImageUrl: z.string().default(""),
  // Comma or newline separated; every new order is e-mailed here.
  notifyEmails: z.string().default(""),
});

export type SiteSettings = z.infer<typeof siteSettingsSchema>;

export const SETTINGS_KEY = "site";

export function parseSettings(value: unknown): SiteSettings {
  const parsed = siteSettingsSchema.safeParse(value ?? {});
  return parsed.success ? parsed.data : siteSettingsSchema.parse({});
}

export function parseEmailList(value: string) {
  return value
    .split(/[\s,;]+/)
    .map((e) => e.trim())
    .filter(Boolean);
}
