import { describe, expect, it } from "vitest";
import { SLOTS } from "./numbers";
import { buildSchedule } from "./schedule";

describe("buildSchedule", () => {
  const counts = { breakfast: 7, lunch: 7, snack: 7, dinner: 5 };

  it("never repeats a dish within 3 days and shares days evenly", () => {
    for (const seed of [1, 2, 99]) {
      const s = buildSchedule(counts, 30, seed);
      expect(s).toHaveLength(30);
      for (const slot of SLOTS) {
        for (let d = 0; d < 30; d++) {
          for (let back = 1; back <= 3 && d - back >= 0; back++) expect(s[d][slot]).not.toBe(s[d - back][slot]);
        }
        const uses = new Array(counts[slot]).fill(0);
        s.forEach((day) => uses[day[slot]]++);
        expect(Math.max(...uses) - Math.min(...uses)).toBeLessThanOrEqual(1);
      }
    }
  });

  it("is repeatable per seed and changes with a new seed", () => {
    expect(buildSchedule(counts, 30, 5)).toEqual(buildSchedule(counts, 30, 5));
    expect(buildSchedule(counts, 30, 5)).not.toEqual(buildSchedule(counts, 30, 6));
  });

  it("refuses too few dishes", () => {
    expect(() => buildSchedule({ ...counts, snack: 3 })).toThrow();
  });
});
