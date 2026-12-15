import { describe, expect, it } from "vitest";
import { aisleOf, amountOf, groceries } from "./groceries";
import type { Meal } from "./plan";

describe("amountOf", () => {
  it("prefers weight or volume, else the count", () => {
    expect(amountOf("200 g")).toEqual({ n: 200, unit: "g" });
    expect(amountOf("2 slices (60 g)")).toEqual({ n: 60, unit: "g" });
    expect(amountOf("1 tbsp (15 ml)")).toEqual({ n: 15, unit: "ml" });
    expect(amountOf("1.5 kg")).toEqual({ n: 1500, unit: "g" });
    expect(amountOf("1/2 tsp")).toEqual({ n: 0.5, unit: "tsp" });
    expect(amountOf("2 cloves")).toEqual({ n: 2, unit: "clove" });
    expect(amountOf("half (60 g)")).toEqual({ n: 60, unit: "g" });
    expect(amountOf("3")).toEqual({ n: 3, unit: "piece" });
    expect(amountOf("to taste")).toBeNull();
  });
});

describe("aisleOf", () => {
  it("puts canned and frozen things in their own aisles, not with fresh ones", () => {
    expect(["Canned chopped tomatoes", "Frozen peas", "Chicken stock", "Peanut butter", "Egg whites", "Cooked rice", "Red bell pepper", "Unsweetened almond milk", "Whey protein powder", "Firm tofu", "Hummus"].map(aisleOf))
      .toEqual(["Pantry", "Frozen", "Pantry", "Pantry", "Dairy and eggs", "Bread and grains", "Fruit and vegetables", "Dairy and eggs", "Pantry", "Meat, fish and tofu", "Pantry"]);
  });
});

describe("groceries", () => {
  const meal = (name: string, ingredients: [string, string][]): Meal =>
    ({ name, kcal: 0, protein_g: 0, carbs_g: 0, fat_g: 0, prep_min: 5, steps: [], ingredients: ingredients.map(([item, qty]) => ({ item, qty })) });
  const plan = {
    library: {
      breakfast: [meal("Eggs", [["whole egg", "2 pieces"], ["salt", "to taste"], ["Spinach", "80 g"]]), meal("Oats", [["rolled oats", "60 g"]])],
      lunch: [meal("Chicken", [["chicken breast", "450 g"], ["onion, chopped", "1 medium (110 g)"], ["olive oil", "1 tbsp"]])],
      snack: [meal("Yogurt", [["greek yogurt", "170 g"], ["cinnamon", "1/2 tsp"]])],
      dinner: [meal("Dal", [["onion", "100 g"], ["cumin seeds", "1 tsp"], ["olive oil", "1 tbsp"]])],
    },
    schedule: [0, 1, 0].map((b) => ({ breakfast: b, lunch: 0, snack: 0, dinner: 0 })),
  };

  it("adds up each item over the days, and splits off the small amounts", () => {
    const { buy, check } = groceries(plan, 0, 3);
    expect(buy.map((l) => [l.aisle, l.item, l.amount])).toEqual([
      ["Fruit and vegetables", "Onion", "630 g"],
      ["Fruit and vegetables", "Spinach", "160 g"],
      ["Meat, fish and tofu", "Chicken breast", "1.4 kg"],
      ["Dairy and eggs", "Greek yogurt", "510 g"],
      ["Dairy and eggs", "Whole egg", "4"],
      ["Bread and grains", "Rolled oats", "60 g"],
      ["Pantry", "Olive oil", "6 tbsp"],
    ]);
    expect(check.map((l) => [l.item, l.amount])).toEqual([["Cinnamon", "1.5 tsp"], ["Cumin seeds", "3 tsp"], ["Salt", ""]]);
  });

  it("puts spellings of one thing together, in one amount", () => {
    const p = {
      library: {
        breakfast: [meal("A", [["boiled eggs", "2 pieces"], ["olive oil", "100 ml"], ["Plain Greek yogurt", "100 g"], ["potatoes", "200 g"]])],
        lunch: [meal("B", [["whole egg", "1 piece"], ["olive oil", "2 tbsp"], ["greek yogurt", "50 g"], ["potato", "1 medium (150 g)"]])],
        snack: [meal("C", [["Eggs", "3"], ["olive oil", "1 tsp"], ["blueberries", "50 g"]])],
        dinner: [meal("D", [["wholegrain bread", "60 g"], ["whole grain bread", "2 slices (60 g)"], ["blueberry", "20 g"]])],
      },
      schedule: [{ breakfast: 0, lunch: 0, snack: 0, dinner: 0 }],
    };
    expect(groceries(p, 0, 1).buy.map((l) => [l.item, l.amount])).toEqual([
      ["Blueberry", "70 g"],
      ["Potato", "350 g"],
      ["Eggs", "6"],
      ["Greek yogurt", "150 g"],
      ["Wholegrain bread", "120 g"],
      ["Olive oil", "135 ml"],
    ]);
  });

  it("merges the same thing named two ways, buys rice and noodles dry, and leaves out ice", () => {
    const p = {
      library: {
        breakfast: [meal("A", [["ground turkey", "180 g"], ["whey protein powder", "30 g"], ["salt and pepper", "to taste"], ["oregano", "1 tsp"]])],
        lunch: [meal("B", [["lean ground turkey", "170 g"], ["whey or casein protein powder", "30 g"], ["salt and black pepper", "to taste"], ["dried oregano", "1 tsp"]])],
        snack: [meal("C", [["cooked rice", "150 g"], ["ice cubes", "4 pieces"], ["water", "200 ml"]])],
        dinner: [meal("D", [["cooked noodles", "150 g"], ["rice", "50 g"], ["black beans", "100 g"], ["beans", "50 g"], ["soy milk unsweetened", "200 ml"], ["soy milk", "100 ml"], ["garlic powder", "1 tsp"]])],
      },
      schedule: [{ breakfast: 0, lunch: 0, snack: 0, dinner: 0 }],
    };
    const { buy, check } = groceries(p, 0, 1);
    expect(buy.map((l) => [l.item, l.amount])).toEqual([
      ["Beans", "50 g"],
      ["Black beans", "100 g"],
      ["Ground turkey", "350 g"],
      ["Soy milk", "300 ml"],
      ["Noodles", "60 g"],
      ["Rice", "100 g"],
      ["Whey protein powder", "60 g"],
    ]);
    expect(check.map((l) => [l.item, l.amount])).toEqual([["Garlic powder", "1 tsp"], ["Oregano", "2 tsp"], ["Salt and pepper", ""]]);
  });

  it("stops at the end of the plan", () => {
    expect(groceries(plan, 2, 7).buy.find((l) => l.item === "Chicken breast")?.amount).toBe("450 g");
  });
});
