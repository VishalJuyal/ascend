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

  it("knows the cheeses, pastas and sauces that hide an allergen", () => {
    expect(problems(meal("80 g halloumi, sliced"), ["dairy"], "veg")).toEqual(["dairy: halloumi"]);
    expect(problems(meal("Gruyère"), ["dairy"], "nonveg")).toEqual(["dairy: gruyere"]);
    expect(problems(meal("200 g penne"), ["gluten"], "nonveg")).toEqual(["gluten: penne"]);
    expect(problems(meal("2 tbsp basil pesto"), ["tree_nut", "dairy"], "nonveg")).toHaveLength(2);
    expect(problems(meal("Beef steak"), [], "veg")).toEqual(["veg: beef"]);
    expect(problems(meal("Cauliflower steak", "Soy mince"), [], "veg")).toEqual([]);
  });

  it("does not flag look-alikes", () => {
    expect(problems(meal("Peanut butter", "Coconut milk", "Butter beans", "Almond milk"), ["dairy"], "nonveg")).toEqual([]);
    expect(problems(meal("Eggplant", "Eggless mayo"), ["egg"], "nonveg")).toEqual([]);
    expect(problems(meal("Buckwheat", "Jowar roti", "Rice noodles", "Gluten-free bread", "Besan flour"), ["gluten"], "nonveg")).toEqual([]);
    expect(problems(meal("Nutmeg", "Coconut", "Butternut squash"), ["tree_nut", "dairy"], "nonveg")).toEqual([]);
    expect(problems(meal("Tamari"), ["gluten"], "nonveg")).toEqual([]);
  });

  it("a 'free' phrase only clears its own allergen, and only the words right after it", () => {
    expect(problems(meal("Gluten-free soy sauce"), ["gluten", "soy"], "nonveg")).toEqual(["soy: soy"]);
    expect(problems(meal("All are peanut\u2011free"), ["peanut"], "veg")).toEqual([]); // the non-breaking hyphen models write
    expect(problems(meal("Egg-free pasta"), ["gluten", "egg"], "nonveg")).toEqual(["gluten: pasta"]);
    expect(problems(meal("Dairy-free Greek yogurt with parmesan"), ["dairy"], "nonveg")).toEqual(["dairy: parmesan"]);
    const reply = (name: string) => ({ name, ingredients: [] });
    expect(problems(reply("Here's a dairy-free idea. Or try a paneer wrap"), ["dairy"], "nonveg")).toEqual(["dairy: paneer"]);
    expect(problems(reply("Roasted chana, all peanut-free too."), ["peanut"], "nonveg")).toEqual([]);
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
  it("faith and custom avoids: beef, pork, alcohol, Jain roots", () => {
    expect(problems(meal("200 g pork belly"), ["pork"], "nonveg")).toEqual(["pork: pork"]);
    expect(problems(meal("Chicken sausage"), ["pork"], "nonveg")).toEqual([]);
    expect(problems(meal("50 ml white wine"), ["alcohol"], "nonveg")).toEqual(["alcohol: wine"]);
    expect(problems(meal("1 tbsp red wine vinegar"), ["alcohol"], "nonveg")).toEqual([]);
    expect(problems(meal("Tofu steak"), ["beef"], "nonveg")).toEqual([]);
    expect(problems(meal("150 g beef mince"), ["beef"], "nonveg")).toEqual(["beef: beef"]);
    expect(problems(meal("2 potatoes"), ["root_veg"], "veg")).toEqual(["root_veg: potato"]);
    expect(problems(meal("1 tsp garlic powder"), ["root_veg"], "veg")).toEqual(["root_veg: garlic"]);
  });
});
