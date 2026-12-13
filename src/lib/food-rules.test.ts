import { describe, expect, it } from "vitest";
import { problems } from "./food-rules";

const meal = (...items: string[]) => ({ name: "Test meal", ingredients: items.map((item) => ({ item })) });

describe("food rules", () => {
  it("catches allergens in ingredients and names", () => {
    expect(problems(meal("2 tbsp peanut butter"), ["peanut"], "nonveg")).toEqual(["peanut: peanut"]);
    expect(problems({ name: "Kaju curry", ingredients: [] }, ["tree_nut"], "nonveg")).toEqual(["tree_nut: kaju"]);
    expect(problems(meal("Whole wheat roti"), ["gluten"], "nonveg")).toHaveLength(1);
    expect(problems(meal("Soy sauce"), ["gluten", "soy"], "nonveg")).toHaveLength(2);
    expect(problems(meal("Hummus"), ["sesame"], "nonveg")).toHaveLength(1);
    expect(problems(meal("3 eggs"), ["egg"], "nonveg")).toHaveLength(1);
  });

  it("does not flag look-alikes", () => {
    expect(problems(meal("Peanut butter", "Coconut milk", "Butter beans", "Almond milk"), ["dairy"], "nonveg")).toEqual([]);
    expect(problems(meal("Eggplant", "Eggless mayo"), ["egg"], "nonveg")).toEqual([]);
    expect(problems(meal("Buckwheat", "Jowar roti", "Rice noodles", "Gluten-free bread", "Besan flour"), ["gluten"], "nonveg")).toEqual([]);
    expect(problems(meal("Nutmeg", "Coconut", "Butternut squash"), ["tree_nut", "dairy"], "nonveg")).toEqual([]);
    expect(problems(meal("Tamari"), ["gluten"], "nonveg")).toEqual([]);
  });

  it("enforces diets", () => {
    expect(problems(meal("Chicken keema"), [], "veg")).toEqual(["veg: chicken"]);
    expect(problems(meal("Soya keema"), [], "veg")).toEqual([]);
    expect(problems(meal("Boiled eggs"), [], "egg")).toEqual([]);
    expect(problems(meal("Boiled eggs"), [], "veg")).toEqual(["veg: egg"]);
    expect(problems(meal("Paneer"), [], "veg")).toEqual([]);
    expect(problems(meal("Paneer"), [], "vegan")).toEqual(["vegan: paneer"]);
    expect(problems(meal("Tofu", "Oat milk", "Peanut butter"), [], "vegan")).toEqual([]);
    expect(problems(meal("Prawns"), [], "egg")).toEqual(["egg: prawn"]);
  });
});
