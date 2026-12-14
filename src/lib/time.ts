import type { Slot } from "./numbers";

export type MealTimes = Record<Slot, string>; // "HH:MM" in the user's timezone
export const DEFAULT_MEAL_TIMES: MealTimes = { breakfast: "08:00", lunch: "13:00", snack: "17:00", dinner: "20:00" };

const DAY_MS = 24 * 60 * 60 * 1000;

export function validTimezone(tz: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function parts(tz: string, now: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
    }).formatToParts(now).map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: Number(p.hour) * 60 + Number(p.minute) };
}

// The user's calendar date ("YYYY-MM-DD") and minutes past midnight, DST included.
export const localDate = (tz: string, now = new Date()) => parts(tz, now).date;
export const localMinutes = (tz: string, now = new Date()) => parts(tz, now).minutes;

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);
export const addDays = (date: string, n: number) => new Date(Date.parse(date) + n * DAY_MS).toISOString().slice(0, 10);
export const toMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

// 3 days, or 7 for someone who joined through a creator's or expert's link (profiles.trial_days).
export function trial(startedAt: string | Date, now = new Date(), days = 3) {
  const elapsed = now.getTime() - new Date(startedAt).getTime();
  return { active: elapsed < days * DAY_MS, day: Math.min(days, Math.floor(elapsed / DAY_MS) + 1), endsAt: new Date(new Date(startedAt).getTime() + days * DAY_MS) };
}

// True when `lead` minutes before `hhmm` fell in the last `windowMin` minutes (cron runs every 5).
export function isDue(hhmm: string, lead: number, tz: string, now = new Date(), windowMin = 10) {
  const at = (toMinutes(hhmm) - lead + 1440) % 1440;
  return (localMinutes(tz, now) - at + 1440) % 1440 < windowMin;
}

// Meals whose 1-hour-before reminder is due.
export const dueReminders = (times: MealTimes, tz: string, now = new Date(), windowMin = 10): Slot[] =>
  (Object.keys(times) as Slot[]).filter((slot) => isDue(times[slot], 60, tz, now, windowMin));

/** When something happened, in the user's time zone: "Today, 4:27 pm", "Yesterday, 9:02 am" or "Mon, Dec 8, 7:15 pm". */
export function dayAndTime(iso: string, tz: string, today: string) {
  const at = new Date(iso);
  const day = localDate(tz, at);
  const name = day === today ? "Today" : day === addDays(today, -1) ? "Yesterday"
    : at.toLocaleDateString("en-US", { timeZone: tz, weekday: "short", month: "short", day: "numeric" });
  return `${name}, ${at.toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).toLowerCase()}`;
}
