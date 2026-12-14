import { describe, expect, it } from "vitest";
import { generateLibrary, generateSlot, tidy, type Draft, type PlanInput } from "./plan";

const input: PlanInput = { goal: "lose", diet: "veg", allergies: ["peanut"], kcal: 2000, protein: 150 };

// A dish whose ingredients add up to kcal and protein (by default lunch's target for `input`: 700 kcal, 53 g).
const dish = (name: string, items = ["Rice"], kcal = 700, protein = 53): Draft => {
  const fat = (kcal * 0.27) / 9;
  const carbs = (kcal - protein * 4 - fat * 9) / 4;
  const n = items.length;
  return {
    name, prep_min: 15, steps: ["Cook."],
    ingredients: items.map((item) => ({ item, qty: "100 g", kcal: kcal / n, protein_g: protein / n, carbs_g: carbs / n, fat_g: fat / n })),
  };
};
// The same, sized to the target the prompt asks for.
const fitting = (prompt: string, name: string) => {
  const [, kcal, protein] = prompt.match(/about (\d+) kcal and at least (\d+) g protein/)!.map(Number);
  return dish(name, ["Rice"], kcal, protein);
};

describe("plan generation", () => {
  it("drops unsafe dishes and asks again with the reasons", async () => {
    const prompts: string[] = [];
    const replies = [
      { meals: [dish("Peanut chaat", ["Peanuts"]), dish("Chicken wrap", ["Chicken"]), ...[1, 2, 3, 4, 5].map((i) => dish(`Dal ${i}`, ["Moong dal"]))] },
      { meals: [dish("Paneer tikka", ["Paneer"]), dish("Dal 1", ["Moong dal"]), dish("Poha", ["Flattened rice"])] },
    ];
    const ask = async (p: string) => (prompts.push(p), replies.shift()!) as never;
    const meals = await generateSlot("lunch", input, ask);
    expect(meals.map((m) => m.name)).toEqual(["Dal 1", "Dal 2", "Dal 3", "Dal 4", "Dal 5", "Paneer tikka", "Poha"]);
    expect(prompts[1]).toContain("Peanut chaat (peanut: peanut)");
    expect(prompts[1]).toContain("Chicken wrap (veg: chicken)");
    expect(prompts[1]).toContain("Create 2 different");
  });

  it("fails loudly when it cannot find enough safe dishes", async () => {
    const ask = async () => ({ meals: [dish("Peanut chaat", ["Peanuts"])] }) as never;
    await expect(generateSlot("snack", input, ask)).rejects.toThrow(/safe snack/);
  });

  it("asks again for dishes far off the target and keeps the ones on it", async () => {
    const prompts: string[] = [];
    const replies = [
      { meals: [...[1, 2, 3, 4, 5].map((i) => dish(`Bowl ${i}`)), dish("Thin soup", ["Broth"], 300, 10), dish("Big salad", ["Leaves"], 700, 20)] },
      { meals: [dish("Bowl 6"), dish("Bowl 7")] },
    ];
    const meals = await generateSlot("lunch", input, async (p: string) => (prompts.push(p), replies.shift()!) as never);
    expect(meals.map((m) => m.name)).toEqual(["Bowl 1", "Bowl 2", "Bowl 3", "Bowl 4", "Bowl 5", "Bowl 6", "Bowl 7"]);
    expect(prompts[1]).toContain("Thin soup (10 g protein, needs at least 53)");
    expect(prompts[1]).toContain("Big salad (20 g protein, needs at least 53)");
  });

  it("uses the closest dishes, with their real numbers, when nothing on target comes back", async () => {
    let call = 0;
    const ask = async () => {
      const k = call++;
      return { meals: Array.from({ length: 7 }, (_, i) => dish(`Soup ${k}-${i}`, ["Lentils"], 700, 20 + k * 7 + i)) } as never;
    };
    const meals = await generateSlot("lunch", input, ask);
    expect(call).toBe(3);
    expect(meals.map((m) => m.protein_g)).toEqual([40, 39, 38, 37, 36, 35, 34]); // never shown as the 53 g target
  });

  it("builds all four slots", async () => {
    let n = 0;
    const ask = async (p: string) => ({ meals: Array.from({ length: 7 }, () => fitting(p, `Dish ${n++}`)) }) as never;
    const lib = await generateLibrary(input, ask);
    expect(Object.values(lib).map((l) => l.length)).toEqual([7, 7, 7, 7]);
  });

  it("drops a dish that already appeared in an earlier slot", async () => {
    let call = 0;
    const ask = async (p: string) => {
      const k = call++;
      return { meals: Array.from({ length: 7 }, (_, i) => fitting(p, k === 1 && i === 0 ? "Dish 0-0" : `Dish ${k}-${i}`)) } as never;
    };
    const lib = await generateLibrary(input, ask);
    expect(lib.lunch.map((m) => m.name)).not.toContain("Dish 0-0");
    expect(lib.lunch).toHaveLength(6);
  });
});

describe("tidy", () => {
  it("adds a dish up from its ingredients", () => {
    const eggs = { item: "Eggs", qty: "2 large", kcal: 140, protein_g: 12, carbs_g: 1, fat_g: 10 };
    const toast = { item: "Wholegrain toast", qty: "1 slice", kcal: 80, protein_g: 4, carbs_g: 14, fat_g: 1 };
    expect(tidy({ name: " Eggs on toast ", prep_min: 10, steps: ["Cook."], ingredients: [eggs, toast] })).toEqual({
      name: "Eggs on toast", kcal: 220, protein_g: 16, carbs_g: 15, fat_g: 11, prep_min: 10, steps: ["Cook."],
      ingredients: [{ item: "Eggs", qty: "2 large" }, { item: "Wholegrain toast", qty: "1 slice" }],
    });
  });

  it("starts a dish name with a capital and plain hyphens", () => {
    expect(tidy(dish("tofu broccoli sheet\u2011pan", ["Tofu"])).name).toBe("Tofu broccoli sheet-pan");
  });

  it("keeps the amount out of an ingredient's name", () => {
    const d = dish("X", ["Firm tofu, 250 g", "Broccoli (200 g)", "Olive oil"]);
    d.ingredients = d.ingredients.map((i, k) => ({ ...i, qty: ["250 g", "200 g", "1 tbsp"][k] }));
    expect(tidy(d).ingredients.map((i) => i.item)).toEqual(["Firm tofu", "Broccoli", "Olive oil"]);
  });

  it("trusts protein, carbs and fat over a calorie sum that doesn't match them", () => {
    const d = dish("X", ["Rice"], 450, 30);
    d.ingredients[0] = { ...d.ingredients[0], kcal: 900, carbs_g: 45, fat_g: 16 };
    expect(tidy(d).kcal).toBe(445); // 4*30 + 4*45 + 9*16 = 444
  });
});
