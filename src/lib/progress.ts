import { dayTotals, type Food } from "./food";
import type { MonthPlan } from "./month";
import { type Goal, SLOTS, type Slot } from "./numbers";
import { addDays, daysBetween, type MealTimes, toMinutes } from "./time";
import { EXERCISES, weekday } from "./workouts";

// Real numbers for the end-of-trial screen. Never a promise, only what the person actually did.
export function trialStats(plan: Pick<MonthPlan, "starts_on" | "library" | "schedule" | "targets">, eaten: Record<number, Slot[]>, foods: Food[] = [], days = 3) {
  let ticked = 0, fullDays = 0, proteinDays = 0;
  for (let d = 0; d < days; d++) {
    const done = eaten[d] ?? [];
    ticked += done.length;
    if (SLOTS.every((s) => done.includes(s))) fullDays++;
    const date = addDays(plan.starts_on, d);
    const { protein } = dayTotals(plan, d, done, foods.filter((f) => f.day === date));
    if (protein >= 0.9 * plan.targets.protein) proteinDays++;
  }
  return { ticked, total: days * SLOTS.length, fullDays, proteinDays };
}

export type ProgressInput = {
  today: string; // the member's local date, "YYYY-MM-DD"
  minutes: number; // minutes past midnight there: a meal whose time hasn't come yet isn't missed
  since: string; // the day they started: nothing before it counts
  startMinutes: number; // when on that day they started: a meal before then wasn't theirs to miss
  mealTimes: MealTimes;
  meals: Record<string, Slot[]>; // date → meals ticked
  workouts: string[]; // dates a workout was marked done
  week: boolean[]; // Monday first: a workout is planned that weekday
  weights: { day: string; kg: number }[]; // oldest first
  checks: { exercise: string; score: number | null }[]; // newest first
  goal: Goal;
  planKg: number; // the weight their plan was built for
};
export type Mood = "new" | "slow" | "building" | "great";
export type CalendarDay = { date: string; meals: number; workout: boolean; state: "before" | "past" | "today" | "future" };
export type Tip = { text: string; href?: string; action?: string };
/** The headline and line under it for each mood: on the Progress board and in the weekly email. */
export const MOOD = {
  new: ["Your first week starts now", "Tick meals as you eat them and mark workouts done. This page fills in as you go."],
  slow: ["Slow start? That's normal", "Every day is a fresh chance. Start with the first step below."],
  building: ["You're building the habit", "A few more days on track and it starts to feel easy."],
  great: ["You're on a roll", "Keep the streak going. Small days add up."],
} as const;
export type Progress = {
  mood: Mood;
  streak: number;
  calendar: CalendarDay[]; // 4 weeks, Monday first, ending with this week
  meals: { ticked: number; due: number }; // the last 7 days
  workouts: { done: number; planned: number }; // this week
  form: { name: string; score: number; change: number | null } | null;
  weight: { latest: number; change: number; weeks: number; points: { day: string; kg: number }[] } | null;
  tips: Tip[];
};

const ON_TRACK = 3; // meals ticked, of 4, for a day to count toward the streak
const SLOT_NAME: Record<Slot, string> = { breakfast: "Breakfast", lunch: "Lunch", snack: "Your snack", dinner: "Dinner" };
const TODAY_LINK = { href: "/app/today", action: "Open Today" };
const TRAIN_LINK = { href: "/app/train", action: "Open Train" };
const round1 = (x: number) => Math.round(x * 10) / 10;

/** The last 4 weeks in numbers, and up to 3 next steps. Kind on purpose: a slow start gets a plan, not a scolding. */
export function progress(i: ProgressInput): Progress {
  const ticked = (date: string) => i.meals[date] ?? [];
  const onTrack = (date: string) => date >= i.since && ticked(date).length >= ON_TRACK;
  const run = (end: string) => {
    let n = 0;
    for (let d = end; onTrack(d); d = addDays(d, -1)) n++;
    return n;
  };
  const yesterday = addDays(i.today, -1);
  // Today joins the streak once it's on track; until then the streak still stands from yesterday.
  const streak = (onTrack(i.today) ? 1 : 0) + run(yesterday);
  const ended = onTrack(i.today) || onTrack(yesterday) ? 0 : run(addDays(i.today, -2));

  const monday = addDays(i.today, -weekday(i.today));
  const calendar = Array.from({ length: 28 }, (_, k): CalendarDay => {
    const date = addDays(monday, k - 21);
    const state = date > i.today ? "future" : date < i.since ? "before" : date === i.today ? "today" : "past";
    return { date, meals: ticked(date).length, workout: i.workouts.includes(date), state };
  });

  // The last 7 days. Today's meals count once their time has come, or once ticked early.
  let mealsTicked = 0, mealsDue = 0;
  const missed = { breakfast: 0, lunch: 0, snack: 0, dinner: 0 } as Record<Slot, number>;
  const days = { breakfast: 0, lunch: 0, snack: 0, dinner: 0 } as Record<Slot, number>;
  for (let k = 6; k >= 0; k--) {
    const date = addDays(i.today, -k);
    if (date < i.since) continue;
    for (const s of SLOTS) {
      const eaten = ticked(date).includes(s);
      if (!eaten && ((date === i.today && toMinutes(i.mealTimes[s]) > i.minutes) || (date === i.since && toMinutes(i.mealTimes[s]) < i.startMinutes))) continue;
      mealsDue++;
      days[s]++;
      if (eaten) mealsTicked++;
      else missed[s]++;
    }
  }

  const dayOf = (k: number) => addDays(monday, k);
  const done = i.workouts.filter((d) => d >= monday && d <= dayOf(6)).length;
  const planned = i.week.filter(Boolean).length;
  // Planned days already gone this week; behind only when one of them was skipped.
  const pastPlanned = i.week.filter((p, k) => p && dayOf(k) < i.today && dayOf(k) >= i.since).length;

  const scored = i.checks.filter((c): c is { exercise: string; score: number } => c.score != null);
  // "Push-up (on your knees is fine)" reads as "push-up" in a sentence.
  const name = (key: string) => ((EXERCISES as Record<string, { name: string } | undefined>)[key]?.name ?? key).replace(/ \(.*\)$/, "");
  const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  const form = scored.length
    ? { name: name(scored[0].exercise), score: scored[0].score, change: scored.length > 1 ? Math.round(scored[0].score - avg(scored.slice(1, 4).map((c) => c.score))) : null }
    : null;
  // Each exercise's newest score: an old low score that was since filmed again doesn't count.
  const newest = scored.filter((c, k) => scored.findIndex((x) => x.exercise === c.exercise) === k);
  const weakest = newest.reduce<(typeof newest)[number] | null>((w, c) => (!w || c.score < w.score ? c : w), null);

  const w = i.weights;
  const first = w[0], last = w.at(-1);
  const weight = first && last ? { latest: last.kg, change: round1(last.kg - first.kg), weeks: Math.round(daysBetween(first.day, last.day) / 7), points: w } : null;

  const ratio = mealsDue ? mealsTicked / mealsDue : 0;
  const mood: Mood =
    daysBetween(i.since, i.today) < 2 && mealsTicked < 6 ? "new" : ratio >= 0.8 && streak >= 3 ? "great" : ratio < 0.5 ? "slow" : "building";
  const base = { mood, streak, calendar, meals: { ticked: mealsTicked, due: mealsDue }, workouts: { done, planned }, form, weight };

  if (!Object.values(i.meals).some((m) => m.length) && !i.workouts.length && !i.checks.length && !w.length) {
    return {
      ...base,
      tips: [
        { text: "Tick breakfast when you eat it. One tick starts your streak.", ...TODAY_LINK },
        { text: "After a workout, tap Done on Train so it counts here.", ...TRAIN_LINK },
        { text: "Weigh yourself once a week and log it below.", href: "#weight", action: "Log weight" },
      ],
    };
  }

  const tips: Tip[] = [];
  if (ended >= 2) tips.push({ text: `Your ${ended}-day streak ended. One good day starts a new one: tick today's meals as you eat them.`, ...TODAY_LINK });
  const worst = SLOTS.reduce((a, s) => (missed[s] > missed[a] ? s : a), SLOTS[0]);
  if (missed[worst] >= 2 && days[worst] >= 3) {
    tips.push({ text: `${SLOT_NAME[worst]} is the meal you miss most: ${missed[worst]} of the last ${days[worst]} days. Prep it the night before, or swap it for a quicker dish.`, ...TODAY_LINK });
  }
  if (done < pastPlanned) {
    tips.push({ text: `${done} of ${planned} workouts done this week. Fit in the next one: even 20 minutes counts, and Monday starts a fresh week.`, ...TRAIN_LINK });
  }
  if (weakest && weakest.score < 75) {
    tips.push({ text: `Your ${name(weakest.exercise).toLowerCase()} scored ${weakest.score}. Watch its video, then film one more set.`, ...TRAIN_LINK });
  } else if (form?.change != null && form.change >= 5) {
    tips.push({ text: `Your form score is up ${form.change} points. Keep filming a set a week.` });
  } else if (!scored.length && done) {
    tips.push({ text: "Film one set with the form check: your phone measures every rep.", ...TRAIN_LINK });
  }
  if (!last || daysBetween(last.day, i.today) >= 7) {
    tips.push({ text: "Weigh yourself once a week, at the same time of day, and log it below.", href: "#weight", action: "Log weight" });
  } else if (Math.abs(last.kg - i.planKg) >= 3) {
    const d = round1(Math.abs(last.kg - i.planKg));
    tips.push({ text: `You're ${d} kg ${last.kg < i.planKg ? "lighter" : "heavier"} than when your plan was made. Update it so your calories still fit.`, href: "/start?edit=1", action: "Update plan" });
  } else if (weight && weight.weeks >= 2 && ((i.goal !== "gain" && weight.change >= 1) || (i.goal === "gain" && weight.change <= -1))) {
    tips.push({
      text: i.goal === "gain"
        ? `Your weight is down ${-weight.change} kg. To build muscle, eat every meal in the plan, snacks too.`
        : `Your weight is up ${weight.change} kg in ${weight.weeks} weeks. Ticking every meal for a week shows where the extra comes from.`,
      ...TODAY_LINK,
    });
  }
  if (planned && done >= planned) tips.push({ text: `All ${planned} workouts done this week. That's how strength builds.` });
  if (!tips.length) tips.push({ text: "Keep ticking meals as you eat them. This page updates as you go." });
  return { ...base, tips: tips.slice(0, 3) };
}
