import { describe, expect, it } from "vitest";
import { trialStats } from "./progress";

const meal = (p: number) => ({ name: "x", kcal: 500, protein_g: p, carbs_g: 0, fat_g: 0, prep_min: 1, ingredients: [], steps: [] });
const plan = {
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
});
