// Opening-hours logic, always in German time (Europe/Berlin).
import type { ClosedDay, OpeningHour } from "./types";

export const WEEKDAYS = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];

export type BerlinNow = { weekday: number; minutes: number; date: string };

/** Current weekday (1 = Monday), minutes since midnight and date in Berlin. */
export function berlinNow(at: Date = new Date()): BerlinNow {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Berlin",
    weekday: "short",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get("weekday")) + 1;
  return {
    weekday,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
    date: `${get("year")}-${get("month")}-${get("day")}`,
  };
}

export const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

export const formatTime = (t: string) => t.slice(0, 5);

function previousDate(date: string): string {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
}

/** True if the restaurant is open right now. Handles slots past midnight (e.g. 18:00–01:00). */
export function isOpen(hours: OpeningHour[], closed: ClosedDay[], now: BerlinNow = berlinNow()): boolean {
  const closedDates = new Set(closed.map((c) => c.day));
  const yesterday = now.weekday === 1 ? 7 : now.weekday - 1;

  for (const h of hours) {
    const o = toMinutes(h.opens);
    const c = toMinutes(h.closes);
    const overnight = c <= o;
    if (h.weekday === now.weekday && !closedDates.has(now.date)) {
      if (!overnight && now.minutes >= o && now.minutes < c) return true;
      if (overnight && now.minutes >= o) return true;
    }
    if (h.weekday === yesterday && overnight && now.minutes < c && !closedDates.has(previousDate(now.date))) {
      return true;
    }
  }
  return false;
}

/** "11:30–22:30" style text for one weekday, or "geschlossen". */
export function hoursText(hours: OpeningHour[], weekday: number): string {
  const slots = hours
    .filter((h) => h.weekday === weekday)
    .sort((a, b) => toMinutes(a.opens) - toMinutes(b.opens))
    .map((h) => (formatTime(h.opens) === formatTime(h.closes) ? "durchgehend" : `${formatTime(h.opens)}–${formatTime(h.closes)}`));
  return slots.length ? slots.join(", ") : "geschlossen";
}
