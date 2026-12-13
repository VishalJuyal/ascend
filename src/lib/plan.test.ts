import { describe, expect, it } from "vitest";
import { generateLibrary, generateSlot, tidy, type Meal, type PlanInput } from "./plan";

const dish = (name: string, ...items: string[]): Meal => ({
  name, kcal: 450, protein_g: 30, carbs_g: 45, fat_g: 16, prep_min: 15,
  ingredients: items.map((item) => ({ item, qty: "100 g" })), steps: ["Cook."],
});
const input: PlanInput = { goal: "lose", diet: "veg", allergies: ["peanut"], cuisine: "indian", kcal: 2000, protein: 150 };

describe("plan generation", () => {
  it("drops unsafe dishes and asks again with the reasons", async () => {
    const prompts: string[] = [];
    const replies = [
      { meals: [dish("Peanut chaat", "Peanuts"), dish("Chicken wrap", "Chicken"), ...[1, 2, 3, 4, 5].map((i) => dish(`Dal ${i}`, "Moong dal"))] },
      { meals: [dish("Paneer tikka", "Paneer"), dish("Dal 1", "Moong dal"), dish("Poha", "Flattened rice")] },
    ];
    const ask = async (p: string) => (prompts.push(p), replies.shift()!) as never;
    const meals = await generateSlot("lunch", input, ask);
    expect(meals.map((m) => m.name)).toEqual(["Dal 1", "Dal 2", "Dal 3", "Dal 4", "Dal 5", "Paneer tikka", "Poha"]);
    expect(prompts[1]).toContain("Peanut chaat (peanut: peanut)");
    expect(prompts[1]).toContain("Chicken wrap (veg: chicken)");
    expect(prompts[1]).toContain("Create 2 different");
  });

  it("fails loudly when it cannot find enough safe dishes", async () => {
    const ask = async () => ({ meals: [dish("Peanut chaat", "Peanuts")] }) as never;
    await expect(generateSlot("snack", input, ask)).rejects.toThrow(/safe snack/);
  });

  it("builds all four slots", async () => {
    let n = 0;
    const ask = async () => ({ meals: Array.from({ length: 7 }, () => dish(`Dish ${n++}`, "Rice")) }) as never;
    const lib = await generateLibrary(input, ask);
    expect(Object.values(lib).map((l) => l.length)).toEqual([7, 7, 7, 7]);
  });

  it("drops a dish that already appeared in an earlier slot", async () => {
    let call = 0;
    const ask = async () => {
      const k = call++;
      return { meals: Array.from({ length: 7 }, (_, i) => dish(k === 1 && i === 0 ? "Dish 0-0" : `Dish ${k}-${i}`, "Rice")) } as never;
    };
    const lib = await generateLibrary(input, ask);
    expect(lib.lunch.map((m) => m.name)).not.toContain("Dish 0-0");
    expect(lib.lunch).toHaveLength(6);
  });

  it("fixes calories that don't match the macros", () => {
    expect(tidy({ ...dish("X"), kcal: 900 }).kcal).toBe(445); // 4*30 + 4*45 + 9*16 = 444
    expect(tidy(dish("X")).kcal).toBe(450);
  });
});
