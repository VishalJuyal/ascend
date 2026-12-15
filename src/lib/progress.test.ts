import { describe, expect, it } from "vitest";
import type { Slot } from "./numbers";
import { type Progress, type ProgressInput, progress, trialStats } from "./progress";
import { addDays } from "./time";

const meal = (p: number) => ({ name: "x", kcal: 500, protein_g: p, carbs_g: 0, fat_g: 0, prep_min: 1, ingredients: [], steps: [] });
const plan = {
  starts_on: "2026-12-01",
  library: { breakfast: [meal(40)], lunch: [meal(50)], snack: [meal(15)], dinner: [meal(45)] },
  schedule: Array.from({ length: 30 }, () => ({ breakfast: 0, lunch: 0, snack: 0, dinner: 0 })),
  targets: { kcal: 2000, protein: 150, carbs: 0, fat: 0, maintain: 0, floored: false },
};

describe("trialStats", () => {
  it("counts ticked meals, full days and protein days", () => {
    const s = trialStats(plan, { 0: ["breakfast", "lunch", "snack", "dinner"], 1: ["breakfast", "lunch", "dinner"], 2: ["snack"] });
    // day 0: 150 g (full, protein hit), day 1: 135 g = 90% (protein hit), day 2: 15 g
    expect(s).toEqual({ ticked: 8, total: 12, fullDays: 1, proteinDays: 2 });
  });

  it("counts photo meals: one eaten in a meal's place, and extras", () => {
    const foods = [
      { id: 1, day: "2026-12-02", slot: "lunch" as const, name: "Pizza", kcal: 900, protein_g: 20 },
      { id: 2, day: "2026-12-03", slot: null, name: "Whey shake", kcal: 120, protein_g: 25 },
    ];
    // day 1: 40 + 20 (pizza for lunch) + 15 + 45 = 120 g, short of 135; day 2: 40 + 50 + 15 + 45 + 25 = 175 g
    const s = trialStats(plan, { 1: ["breakfast", "lunch", "snack", "dinner"], 2: ["breakfast", "lunch", "snack", "dinner"] }, foods);
    expect(s.proteinDays).toBe(1);
  });
});

describe("progress", () => {
  const ALL: Slot[] = ["breakfast", "lunch", "snack", "dinner"];
  // Thursday 11 June 2026, 9 pm: every meal of the day is due.
  const input = (over: Partial<ProgressInput> = {}): ProgressInput => ({
    today: "2026-06-11", minutes: 21 * 60, since: "2026-05-01", startMinutes: 0,
    mealTimes: { breakfast: "08:00", lunch: "13:00", snack: "17:00", dinner: "20:00" },
    meals: {}, workouts: [], week: [true, true, true, true, true, false, false], weights: [], checks: [], goal: "lose", planKg: 75,
    ...over,
  });
  const days = (from: string, n: number, slots: Slot[]) => Object.fromEntries(Array.from({ length: n }, (_, k) => [addDays(from, k), slots]));
  const texts = (p: Progress) => p.tips.map((t) => t.text).join(" | ");

  it("gives a new member three first steps", () => {
    const p = progress(input({ since: "2026-06-11" }));
    expect(p.mood).toBe("new");
    expect(p.streak).toBe(0);
    expect(p.tips).toHaveLength(3);
    expect(p.tips[0].text).toMatch(/^Tick breakfast/);
    // 4 weeks from Monday 18 May; they started today (a Thursday), the weekend still to come
    expect(p.calendar[0].date).toBe("2026-05-18");
    expect(p.calendar.map((d) => d.state).slice(-5)).toEqual(["before", "today", "future", "future", "future"]);
    expect(p.calendar[0].state).toBe("before");
  });

  it("counts today in the streak only once it's on track", () => {
    expect(progress(input({ meals: days("2026-06-06", 5, ALL) })).streak).toBe(5);
    expect(progress(input({ meals: { ...days("2026-06-06", 5, ALL), "2026-06-11": ["breakfast", "lunch", "snack"] } })).streak).toBe(6);
  });

  it("doesn't count a meal as missed before its time, but counts an early tick", () => {
    const morning = { since: "2026-06-11", minutes: 9 * 60 };
    expect(progress(input({ ...morning, meals: { "2026-06-11": ["breakfast"] } })).meals).toEqual({ ticked: 1, due: 1 });
    expect(progress(input({ ...morning, meals: { "2026-06-11": ["breakfast", "lunch"] } })).meals).toEqual({ ticked: 2, due: 2 });
  });

  it("doesn't count meals from before they signed up", () => {
    // Started Tuesday at 2:30 pm: Tuesday's breakfast and lunch weren't theirs to miss.
    const p = progress(input({ since: "2026-06-09", startMinutes: 14 * 60 + 30, meals: { "2026-06-09": ["snack", "dinner"] } }));
    expect(p.meals).toEqual({ ticked: 2, due: 10 });
    expect(texts(p)).not.toContain("miss most"); // 2 days of data isn't a pattern yet
  });

  it("meets a slow start with a plan, not a scolding", () => {
    const p = progress(input({ since: "2026-06-05", meals: days("2026-06-05", 7, ["breakfast"]) }));
    expect(p.mood).toBe("slow");
    expect(p.meals).toEqual({ ticked: 7, due: 28 });
    expect(texts(p)).toContain("Lunch is the meal you miss most: 7 of the last 7 days.");
  });

  it("says when a streak ended, and that one good day starts a new one", () => {
    const p = progress(input({ meals: days("2026-06-06", 4, ALL) })); // to Tuesday; nothing Wednesday or today
    expect(p.streak).toBe(0);
    expect(p.tips[0].text).toMatch(/^Your 4-day streak ended\. One good day starts a new one/);
  });

  it("calls workouts behind only after a planned day was skipped", () => {
    const behind = progress(input({ workouts: ["2026-06-08", "2026-06-09"] }));
    expect(behind.workouts).toEqual({ done: 2, planned: 5 });
    expect(texts(behind)).toContain("2 of 5 workouts done this week.");
    expect(texts(progress(input({ workouts: ["2026-06-08", "2026-06-09", "2026-06-10"] })))).not.toContain("workouts done this week");
    expect(texts(progress(input({ today: "2026-06-08", meals: days("2026-06-01", 7, ALL) })))).not.toContain("workouts done");
  });

  it("points at the exercise whose newest score is lowest", () => {
    const checks = [{ exercise: "goblet_squat", score: 82 }, { exercise: "push_up", score: 60 }, { exercise: "goblet_squat", score: 50 }];
    const p = progress(input({ checks, meals: days("2026-06-05", 7, ALL) }));
    expect(p.form).toEqual({ name: "Goblet squat", score: 82, change: 27 });
    expect(texts(p)).toContain("Your push-up scored 60.");
  });

  it("asks for a weekly weigh-in, then flags a plan the weight has outgrown", () => {
    const meals = days("2026-06-05", 7, ALL);
    expect(texts(progress(input({ meals })))).toContain("Weigh yourself once a week");
    const p = progress(input({ meals, weights: [{ day: "2026-05-20", kg: 75 }, { day: "2026-06-09", kg: 71.4 }] }));
    expect(p.weight).toMatchObject({ latest: 71.4, change: -3.6, weeks: 3 });
    expect(p.tips.find((t) => t.href === "/start?edit=1")?.text).toBe("You're 3.6 kg lighter than when your plan was made. Update it so your calories still fit.");
  });

  it("is on a roll after a full week", () => {
    const p = progress(input({ meals: days("2026-06-05", 7, ALL), workouts: ["2026-06-08", "2026-06-09", "2026-06-10", "2026-06-11"] }));
    expect(p).toMatchObject({ mood: "great", streak: 7, meals: { ticked: 28, due: 28 } });
  });
});
