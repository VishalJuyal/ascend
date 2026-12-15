import { expect, it } from "vitest";
import { dayTotals, likelySlot, totals } from "./food";

const item = (name: string, kcal: number, protein_g: number) => ({ name, portion: "1", kcal, protein_g, carbs_g: 10, fat_g: 5 });
const meal = (kcal: number, protein_g: number) => ({ name: "x", kcal, protein_g, carbs_g: 0, fat_g: 0, prep_min: 1, ingredients: [], steps: [] });
const plan = {
  library: { breakfast: [meal(400, 30)], lunch: [meal(600, 40)], snack: [meal(200, 15)], dinner: [meal(700, 45)] },
  schedule: [{ breakfast: 0, lunch: 0, snack: 0, dinner: 0 }],
};
const times = { breakfast: "08:00", lunch: "13:00", snack: "17:00", dinner: "20:00" };

it("adds up the items they kept, times how much they ate", () => {
  const items = [item("Biryani", 600, 25), item("Raita", 90, 4), item("Coke", 140, 0)];
  expect(totals(items)).toEqual({ kcal: 830, protein_g: 29, carbs_g: 30, fat_g: 15 });
  expect(totals(items, 1.5, [2])).toEqual({ kcal: 1035, protein_g: 44, carbs_g: 30, fat_g: 15 });
  expect(totals(items, 0.5, [0, 1, 2])).toEqual({ kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0 });
});

it("counts a photo meal in place of the planned one, adds extras, and ignores unticked slots", () => {
  expect(dayTotals(plan, 0, ["breakfast", "lunch"], [])).toEqual({ kcal: 1000, protein: 70 });
  const foods = [
    { slot: "lunch" as const, kcal: 950, protein_g: 30 }, // pizza instead of lunch
    { slot: null, kcal: 150, protein_g: 4 }, // chai and biscuits
    { slot: "dinner" as const, kcal: 500, protein_g: 20 }, // dinner isn't ticked, so it doesn't count
  ];
  expect(dayTotals(plan, 0, ["breakfast", "lunch"], foods)).toEqual({ kcal: 1500, protein: 64 });
  expect(dayTotals(plan, 0, [], foods.slice(1, 2))).toEqual({ kcal: 150, protein: 4 }); // a day with only an extra
  expect(dayTotals(plan, 5, ["lunch"], foods)).toEqual({ kcal: 1100, protein: 34 }); // past the plan: photo meals still count
});

it("guesses the meal a photo is: the nearest one not ticked yet, or an extra", () => {
  expect(likelySlot(times, [], 13 * 60 + 40)).toBe("lunch");
  expect(likelySlot(times, [], 14 * 60 + 45)).toBe("lunch"); // a late lunch, not the snack
  expect(likelySlot(times, ["lunch"], 13 * 60 + 40)).toBe("snack");
  expect(likelySlot(times, ["breakfast", "lunch", "snack", "dinner"], 21 * 60)).toBeNull();
});
