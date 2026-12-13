import { describe, expect, it } from "vitest";
import { EXERCISES, MAIN_MUSCLES, musclesOf, weekday, weekPlan, WORKOUT_DAYS } from "./workouts";

describe("weekPlan", () => {
  it("trains exactly the chosen number of days", () => {
    for (const d of WORKOUT_DAYS) expect(weekPlan(d, "lean").filter(Boolean)).toHaveLength(d);
  });

  it("every week trains every main muscle", () => {
    for (const d of WORKOUT_DAYS) expect(musclesOf(weekPlan(d, "lean")), `${d} days`).toEqual([...MAIN_MUSCLES]);
  });

  it("with 3 days, each session works the whole body", () => {
    for (const w of weekPlan(3, "lean").filter((w) => w !== null)) {
      expect(musclesOf([w]), w.title).toEqual(expect.arrayContaining(["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Quads", "Hamstrings", "Glutes"]));
    }
  });

  it("5 days means Monday to Friday, weekend off", () => {
    const week = weekPlan(5, "gain");
    expect(week.slice(0, 5).every(Boolean)).toBe(true);
    expect(week.slice(5)).toEqual([null, null]);
  });

  it("sets and reps follow the goal; fixed doses don't", () => {
    const bench = (goal: "gain" | "lose") => weekPlan(5, goal)[0]!.items.find((i) => i.key === "bench_press")!.dose;
    expect(bench("gain")).toMatch(/^4 × 6–8/);
    expect(bench("lose")).toMatch(/^3 × 10–12/);
    expect(weekPlan(5, "gain")[2]!.items.find((i) => i.key === "calf_raise")!.dose).toBe("3 × 12–15");
  });

  it("falls back to 5 days for an unknown number", () => {
    expect(weekPlan(9, "lean")).toEqual(weekPlan(5, "lean"));
  });

  it("every exercise has a YouTube video id", () => {
    for (const e of Object.values(EXERCISES)) expect(e.video, e.name).toMatch(/^[\w-]{11}$/);
  });
});

it("weekday counts from Monday", () => {
  expect(weekday("2026-12-14")).toBe(0); // a Monday
  expect(weekday("2026-12-13")).toBe(6); // a Sunday
});
