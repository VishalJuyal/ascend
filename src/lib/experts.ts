import { addDays, localDate } from "./time";

export type ExpertKind = "coach" | "dietitian" | "doctor" | "creator";
export type Tier = "new" | "rising" | "top" | "doctor";
export type ExpertStats = { kind: ExpertKind; calls_done: number; rating_sum: number; rating_count: number };

// Experts are paid per completed 30-minute call. Better-rated, busier experts earn more and cost 2 credits.
export const PAYOUT: Record<Tier, { usd: number; inr: number; credits: number; label: string }> = {
  new: { usd: 6, inr: 200, credits: 1, label: "New" },
  rising: { usd: 9, inr: 300, credits: 1, label: "Rising" },
  top: { usd: 12, inr: 400, credits: 2, label: "Top" },
  doctor: { usd: 15, inr: 500, credits: 2, label: "Doctor" },
};

// Bayesian average: a few 5-star reviews can't beat a long record, new experts start near 4.0.
const PRIOR = 4.0;
const WEIGHT = 10;
export const rating = (e: ExpertStats) => (PRIOR * WEIGHT + e.rating_sum) / (WEIGHT + e.rating_count);

export function tier(e: ExpertStats): Tier {
  if (e.kind === "doctor") return "doctor";
  const r = rating(e);
  if (e.calls_done >= 100 && r >= 4.7) return "top";
  if (e.calls_done >= 20 && r >= 4.3) return "rising";
  return "new";
}

// "HH:MM on this date in this timezone" as a real instant, DST included.
export function zonedTime(date: string, hhmm: string, tz: string) {
  const guess = Date.parse(`${date}T${hhmm}:00Z`);
  const offset = (t: number) => {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat("en-CA", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
        .formatToParts(new Date(t)).map((x) => [x.type, x.value]),
    );
    return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`) - t;
  };
  const first = guess - offset(guess);
  return new Date(guess - offset(first)); // second pass fixes the hour around a DST switch
}

export type Availability = Partial<Record<"sun" | "mon" | "tue" | "wed" | "thu" | "fri" | "sat", string[]>>;
const DAYS = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"] as const;

// Open 30-minute slots for the next `days` days, at least 2 hours ahead, minus booked ones.
export function openSlots(avail: Availability, tz: string, booked: string[], now = new Date(), days = 7) {
  const taken = new Set(booked.map((b) => new Date(b).getTime()));
  const out: Date[] = [];
  const start = localDate(tz, now);
  for (let d = 0; d < days; d++) {
    const date = addDays(start, d);
    for (const hhmm of avail[DAYS[new Date(`${date}T12:00:00Z`).getUTCDay()]] ?? []) {
      const at = zonedTime(date, hhmm, tz);
      if (at.getTime() - now.getTime() >= 2 * 3600_000 && !taken.has(at.getTime())) out.push(at);
    }
  }
  return out.sort((a, b) => a.getTime() - b.getTime());
}

// Credits reset with each billing month. A month back from the 31st is the last day of a shorter month, as Stripe bills
// (31 Mar goes back to 28 Feb, not 3 Mar).
export function periodStart(currentPeriodEnd: string | null, now = new Date()) {
  if (!currentPeriodEnd) return new Date(now.getTime() - 30 * 86_400_000);
  const d = new Date(currentPeriodEnd);
  const day = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - 1);
  d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
  return d;
}

export type Expert = ExpertStats & {
  id: string; user_id: string | null; name: string; headline: string; bio: string; photo_url: string | null; country: string;
  languages: string[]; timezone: string; availability: Availability; verified: boolean; handle: string | null;
};

export const KIND: Record<ExpertKind, string> = { coach: "Coach", dietitian: "Dietitian", doctor: "Doctor", creator: "Creator" };
// A first headline on approval; experts rewrite it in their profile.
export const HEADLINE: Record<ExpertKind, string> = { coach: "Certified coach", dietitian: "Registered dietitian", doctor: "Doctor (wellness advice)", creator: "Fitness creator" };

// "Tue, 16 Dec, 6:30 PM" in the viewer's own timezone.
export const callTime = (iso: string, tz: string) =>
  new Date(iso).toLocaleString("en-US", { timeZone: tz, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

// Weekly hours: the editor shows one from–to range per day; storage keeps each 30-minute call start.
export const WEEK = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export const HALF_HOURS = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);
export const rangeToSlots = (from: string, to: string) => HALF_HOURS.filter((t) => t >= from && t < to);
export function slotsToRange(slots: string[] = []) {
  const s = slots.filter((t) => HALF_HOURS.includes(t)).sort();
  if (!s.length) return null;
  return { from: s[0], to: HALF_HOURS[HALF_HOURS.indexOf(s.at(-1)!) + 1] ?? "24:00" };
}
export const hasHours = (a: Availability) => Object.values(a ?? {}).some((s) => s?.length);
