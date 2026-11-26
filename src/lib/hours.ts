// Pure opening-hours logic shared by the browser (status badges, time slots)
// and the server (order validation). All times are Europe/Prague wall-clock.

export type WeeklyHours = {
  weekday: number; // 1 = Monday ... 7 = Sunday
  isOpen: boolean;
  opensAt: string;
  closesAt: string;
  lastOrderAt: string;
};

export type SpecialDayHours = {
  date: string; // YYYY-MM-DD
  isOpen: boolean;
  opensAt: string | null;
  closesAt: string | null;
  lastOrderAt: string | null;
  note: string;
};

export type DaySchedule = {
  date: string;
  weekday: number;
  isOpen: boolean;
  opensAt: string;
  closesAt: string;
  lastOrderAt: string;
  note: string;
};

export type OrderingStatus =
  | { state: "open"; today: DaySchedule; slots: string[] }
  | { state: "preorder"; today: DaySchedule; slots: string[] }
  | { state: "closed"; next: DaySchedule | null; note: string }
  | { state: "paused"; message: string };

const SLOT_STEP = 15;
// Earliest a scheduled order can be ready, counted from now / from opening.
const MIN_LEAD = 45;

export function toMinutes(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function fromMinutes(total: number) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function pragueNow(now: Date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Europe/Prague",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  );
  const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(parts.weekday) + 1;
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    weekday,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
  };
}

function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function getDaySchedule(
  date: string,
  weekday: number,
  hours: WeeklyHours[],
  specialDays: SpecialDayHours[],
): DaySchedule {
  const special = specialDays.find((d) => d.date === date);
  const regular = hours.find((h) => h.weekday === weekday);
  if (special) {
    return {
      date,
      weekday,
      isOpen: special.isOpen && !!special.opensAt && !!special.closesAt,
      opensAt: special.opensAt ?? regular?.opensAt ?? "00:00",
      closesAt: special.closesAt ?? regular?.closesAt ?? "00:00",
      lastOrderAt: special.lastOrderAt ?? special.closesAt ?? regular?.lastOrderAt ?? "00:00",
      note: special.note,
    };
  }
  return {
    date,
    weekday,
    isOpen: regular?.isOpen ?? false,
    opensAt: regular?.opensAt ?? "00:00",
    closesAt: regular?.closesAt ?? "00:00",
    lastOrderAt: regular?.lastOrderAt ?? "00:00",
    note: "",
  };
}

export function timeSlots(day: DaySchedule, nowMinutes: number) {
  const opens = toMinutes(day.opensAt);
  const closes = toMinutes(day.closesAt);
  let start = Math.max(opens + 30, nowMinutes + MIN_LEAD);
  start = Math.ceil(start / SLOT_STEP) * SLOT_STEP;
  const slots: string[] = [];
  for (let t = start; t <= closes; t += SLOT_STEP) slots.push(fromMinutes(t));
  return slots;
}

export function getOrderingStatus(
  opts: {
    hours: WeeklyHours[];
    specialDays: SpecialDayHours[];
    orderingEnabled: boolean;
    pauseMessage: string;
  },
  now: Date = new Date(),
): OrderingStatus {
  if (!opts.orderingEnabled) {
    return {
      state: "paused",
      message: opts.pauseMessage || "Objednávky jsou momentálně pozastavené.",
    };
  }
  const { date, weekday, minutes } = pragueNow(now);
  const today = getDaySchedule(date, weekday, opts.hours, opts.specialDays);

  if (today.isOpen) {
    const opens = toMinutes(today.opensAt);
    const last = toMinutes(today.lastOrderAt);
    if (minutes >= opens && minutes <= last) {
      return { state: "open", today, slots: timeSlots(today, minutes) };
    }
    if (minutes < opens) {
      return { state: "preorder", today, slots: timeSlots(today, minutes) };
    }
  }

  let next: DaySchedule | null = null;
  for (let i = 1; i <= 14; i++) {
    const d = addDays(date, i);
    const schedule = getDaySchedule(d, ((weekday - 1 + i) % 7) + 1, opts.hours, opts.specialDays);
    if (schedule.isOpen) {
      next = schedule;
      break;
    }
  }
  return { state: "closed", next, note: today.isOpen ? "" : today.note };
}

export function describeNextOpening(next: DaySchedule | null, now: Date = new Date()) {
  if (!next) return "Momentálně nepřijímáme objednávky.";
  const today = pragueNow(now).date;
  const tomorrow = addDays(today, 1);
  const day =
    next.date === tomorrow
      ? "zítra"
      : ["v pondělí", "v úterý", "ve středu", "ve čtvrtek", "v pátek", "v sobotu", "v neděli"][
          next.weekday - 1
        ];
  return `Objednávky opět přijímáme ${day} od ${next.opensAt}.`;
}

export type HoursGroup = { from: number; to: number; isOpen: boolean; opensAt: string; closesAt: string };

// Collapses consecutive days with identical hours: "Po–Pá 10:00–21:00", "So–Ne 11:00–21:00".
// Weekdays and the weekend are grouped separately and never merged together.
export function groupWeeklyHours(hours: WeeklyHours[]): HoursGroup[] {
  const groups: HoursGroup[] = [];
  for (const h of [...hours].sort((a, b) => a.weekday - b.weekday)) {
    const last = groups.at(-1);
    const sameBlock = last && (last.to <= 5) === (h.weekday <= 5) && last.to === h.weekday - 1;
    const sameTimes =
      last && last.isOpen === h.isOpen && (!h.isOpen || (last.opensAt === h.opensAt && last.closesAt === h.closesAt));
    if (last && sameBlock && sameTimes) last.to = h.weekday;
    else groups.push({ from: h.weekday, to: h.weekday, isOpen: h.isOpen, opensAt: h.opensAt, closesAt: h.closesAt });
  }
  return groups;
}
