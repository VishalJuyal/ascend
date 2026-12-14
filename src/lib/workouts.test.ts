import { describe, expect, it } from "vitest";
import { EXERCISES, MAIN_MUSCLES, musclesOf, PLACES, weekday, weekPlan, WORKOUT_DAYS } from "./workouts";

const SEXES = ["male", "female"] as const;
// Every sex at every place, with a label for failures.
const ALL = SEXES.flatMap((sex) => PLACES.map((place) => ({ sex, place, who: `${sex} at the ${place}` })));
const items = (d: number, sex: (typeof SEXES)[number], place: (typeof PLACES)[number]) => weekPlan(d, "lean", sex, place).flatMap((w) => w?.items ?? []);

describe("weekPlan", () => {
  it("trains exactly the chosen number of days", () => {
    for (const { sex, place, who } of ALL) for (const d of WORKOUT_DAYS) expect(weekPlan(d, "lean", sex, place).filter(Boolean), `${who}, ${d} days`).toHaveLength(d);
  });

  it("every week trains every main muscle", () => {
    for (const { sex, place, who } of ALL) for (const d of WORKOUT_DAYS) expect(musclesOf(weekPlan(d, "lean", sex, place)), `${who}, ${d} days`).toEqual([...MAIN_MUSCLES]);
  });

  it("with 3 days, each session works the whole body", () => {
    for (const { sex, place, who } of ALL) for (const w of weekPlan(3, "lean", sex, place).filter((w) => w !== null)) {
      expect(musclesOf([w]), `${who}: ${w.title}`).toEqual(expect.arrayContaining(["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Quads", "Hamstrings", "Glutes"]));
    }
  });

  it("5 days means Monday to Friday, weekend off", () => {
    for (const { sex, place } of ALL) {
      const week = weekPlan(5, "gain", sex, place);
      expect(week.slice(0, 5).every(Boolean)).toBe(true);
      expect(week.slice(5)).toEqual([null, null]);
    }
  });

  it("sets and reps follow the goal; fixed doses don't", () => {
    const bench = (goal: "gain" | "lose") => weekPlan(5, goal, "male", "gym")[0]!.items.find((i) => i.key === "bench_press")!.dose;
    expect(bench("gain")).toMatch(/^4 × 6–8/);
    expect(bench("lose")).toMatch(/^3 × 10–12/);
    expect(weekPlan(5, "gain", "male", "gym")[2]!.items.find((i) => i.key === "calf_raise")!.dose).toBe("3 × 12–15");
  });

  it("falls back to 5 days for an unknown number", () => {
    for (const { sex, place } of ALL) expect(weekPlan(9, "lean", sex, place)).toEqual(weekPlan(5, "lean", sex, place));
  });

  it("home weeks only use exercises that need no gym", () => {
    for (const sex of SEXES) for (const d of WORKOUT_DAYS) {
      for (const i of items(d, sex, "home")) expect((EXERCISES[i.key] as { home?: true }).home, `${sex}, ${d} days: ${i.name}`).toBe(true);
    }
  });

  it("women's weeks have more glute work, and every video in them shows a woman", () => {
    const glutes = (d: number, sex: (typeof SEXES)[number], place: (typeof PLACES)[number]) => items(d, sex, place).filter((i) => i.muscles.includes("Glutes")).length;
    for (const place of PLACES) for (const d of WORKOUT_DAYS) {
      expect(glutes(d, "female", place), `${place}, ${d} days`).toBeGreaterThan(glutes(d, "male", place));
      for (const i of items(d, "female", place)) expect(i.video, i.name).toBe((EXERCISES[i.key] as { female?: string }).female);
    }
  });

  it("every exercise has a YouTube video id", () => {
    for (const e of Object.values(EXERCISES)) {
      expect(e.video, e.name).toMatch(/^[\w-]{11}$/);
      if ("female" in e) expect(e.female, e.name).toMatch(/^[\w-]{11}$/);
    }
  });
});

it("weekday counts from Monday", () => {
  expect(weekday("2026-12-14")).toBe(0); // a Monday
  expect(weekday("2026-12-13")).toBe(6); // a Sunday
});
