export function formatPrice(value: number) {
  return `${value.toLocaleString("cs-CZ")} Kč`;
}

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

// Czech plural: 1 objednávka, 2–4 objednávky, 0 or 5+ objednávek.
export function plural(n: number, one: string, few: string, many: string) {
  return `${n} ${n === 1 ? one : n >= 2 && n <= 4 ? few : many}`;
}

export const WEEKDAYS = ["Pondělí", "Úterý", "Středa", "Čtvrtek", "Pátek", "Sobota", "Neděle"];
export const WEEKDAYS_SHORT = ["Po", "Út", "St", "Čt", "Pá", "So", "Ne"];

// 1–5 -> "Po–Pá" (short) or "Pondělí – Pátek"; a single day keeps its own name.
export function formatDayRange(from: number, to: number, short = false) {
  const names = short ? WEEKDAYS_SHORT : WEEKDAYS;
  if (from === to) return names[from - 1];
  return short ? `${names[from - 1]}–${names[to - 1]}` : `${names[from - 1]} – ${names[to - 1]}`;
}

export const ALLERGENS: Record<string, string> = {
  "1": "Obiloviny obsahující lepek",
  "2": "Korýši",
  "3": "Vejce",
  "4": "Ryby",
  "5": "Arašídy",
  "6": "Sójové boby",
  "7": "Mléko",
  "8": "Skořápkové plody",
  "9": "Celer",
  "10": "Hořčice",
  "11": "Sezamová semena",
  "12": "Oxid siřičitý a siřičitany",
  "13": "Vlčí bob (lupina)",
  "14": "Měkkýši",
};

export function formatDateCz(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return `${d}. ${m}. ${y}`;
}

export function formatDateTime(date: Date) {
  return date.toLocaleString("cs-CZ", {
    timeZone: "Europe/Prague",
    day: "numeric",
    month: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTime(date: Date) {
  return date.toLocaleTimeString("cs-CZ", {
    timeZone: "Europe/Prague",
    hour: "2-digit",
    minute: "2-digit",
  });
}
