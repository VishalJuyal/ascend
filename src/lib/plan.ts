import { z } from "zod";
import { askJson } from "./ai";
import { problems, type Allergy, type Diet } from "./food-rules";
import { SLOTS, slotTargets, type Goal, type Slot } from "./numbers";

export const MealSchema = z.object({
  name: z.string(),
  kcal: z.number(),
  protein_g: z.number(),
  carbs_g: z.number(),
  fat_g: z.number(),
  prep_min: z.number(),
  ingredients: z.array(z.object({ item: z.string(), qty: z.string() })),
  steps: z.array(z.string()),
});
export type Meal = z.infer<typeof MealSchema>;
export type Library = Record<Slot, Meal[]>;

export type PlanInput = {
  goal: Goal;
  diet: Diet;
  allergies: Allergy[];
  kcal: number;
  protein: number;
  avoid?: string[]; // last month's dishes
};

const PER_SLOT = 7;
const MIN_SLOT = 4; // the schedule needs more than 3 dishes per slot

export const DIET_TEXT: Record<Diet, string> = {
  nonveg: "eats everything (meat, fish, eggs, dairy)",
  egg: "vegetarian who eats eggs (no meat, fish or seafood)",
  veg: "vegetarian (dairy is fine; no meat, fish, seafood or eggs)",
  vegan: "vegan (no meat, fish, eggs, dairy, ghee or honey)",
};
export const ALLERGY_TEXT: Record<Allergy, string> = {
  peanut: "peanuts (incl. peanut oil, groundnut)",
  tree_nut: "tree nuts (almonds, cashews, walnuts, pistachios, etc.)",
  dairy: "dairy (milk, cheese, yogurt, butter, cream, whey, ghee)",
  egg: "eggs (incl. mayonnaise)",
  gluten: "gluten (wheat, barley, rye, regular oats, bread, pasta, couscous, soy sauce)",
  soy: "soy (tofu, soy milk, soy sauce, edamame, tempeh)",
  fish: "fish",
  shellfish: "shellfish (prawns, shrimp, crab, squid)",
  sesame: "sesame (tahini, hummus, sesame oil)",
};
const GOAL_TEXT: Record<Goal, string> = {
  lose: "lose fat while keeping muscle: filling, high protein, lots of vegetables",
  lean: "get lean: high protein, balanced carbs",
  gain: "build muscle: high protein, enough carbs to train hard",
};
// Each slot gets its own style so parallel calls don't all return the same few dishes.
const SLOT_TEXT: Record<Slot, string> = {
  breakfast: "breakfast (breakfast-style dishes: eggs, oats, yogurt bowls, toast, smoothies, pancakes)",
  lunch: "lunch (a full plate: protein, a grain or potato, vegetables; no egg dishes, breakfast covers eggs)",
  snack: "snack (no-cook or 5 minutes: fruit, yogurt, boiled eggs, hummus and vegetables, cottage cheese, a shake; never a full meal)",
  dinner: "dinner (lighter than lunch: soups, stir-fries, grills, salads or sheet-pan dishes with plenty of vegetables; no egg dishes)",
};

function prompt(slot: Slot, n: number, p: PlanInput, avoid: string[], rejected: string[]) {
  const t = slotTargets(p, slot);
  return [
    `Create ${n} different ${SLOT_TEXT[slot]} recipes for one person.`,
    `- Diet: ${DIET_TEXT[p.diet]}.`,
    "- Universal everyday dishes anyone can cook from a normal supermarket anywhere in the world. No dishes tied to one regional cuisine (no roti, dal, dosa, kimchi stew and the like).",
    p.allergies.length ? `- Allergies, never use: ${p.allergies.map((a) => ALLERGY_TEXT[a]).join("; ")}.` : "",
    `- Each one about ${t.kcal} kcal with at least ${t.protein} g protein. Goal: ${GOAL_TEXT[p.goal]}.`,
    "- Everyday grocery ingredients with metric quantities (g, ml, tbsp, pieces). 3 to 6 short steps. Realistic prep minutes.",
    "- Macros must be honest estimates for the stated quantities.",
    `- Make them clearly different from each other${avoid.length ? ` and from: ${avoid.join("; ")}` : ""}.`,
    rejected.length ? `- These broke the rules above, do not repeat them: ${rejected.join("; ")}.` : "",
    "- Vary the main protein: no single protein source in more than 2 of them.",
    "- Use the dish's common name, like 'Greek yogurt bowl' or 'Lentil soup', in sentence case (max 5 words, no stacked adjectives).",
  ]
    .filter(Boolean)
    .join("\n");
}

// Rounds numbers and trusts protein/carbs/fat over a calorie figure that doesn't add up.
export function tidy(m: Meal): Meal {
  const fromMacros = 4 * m.protein_g + 4 * m.carbs_g + 9 * m.fat_g;
  const kcal = Math.abs(fromMacros - m.kcal) > 0.15 * fromMacros ? fromMacros : m.kcal;
  const r = Math.round;
  return {
    ...m,
    name: m.name.trim(),
    kcal: r(kcal / 5) * 5,
    protein_g: r(m.protein_g),
    carbs_g: r(m.carbs_g),
    fat_g: r(m.fat_g),
    prep_min: Math.max(1, r(m.prep_min)),
  };
}

const Batch = z.object({ meals: z.array(MealSchema) });

// Asks for 7 dishes, drops any that break an allergy or diet rule, and asks again (twice at most) for the rest.
export async function generateSlot(slot: Slot, p: PlanInput, ask = askJson): Promise<Meal[]> {
  const ok: Meal[] = [];
  const rejected: string[] = [];
  for (let attempt = 0; attempt < 3 && ok.length < PER_SLOT; attempt++) {
    const avoid = [...(p.avoid ?? []), ...ok.map((m) => m.name)];
    const { meals } = await ask(prompt(slot, PER_SLOT - ok.length, p, avoid, rejected), Batch, "meals");
    for (const m of meals) {
      const why = problems(m, p.allergies, p.diet);
      const dupe = ok.some((o) => o.name.toLowerCase() === m.name.trim().toLowerCase());
      if (why.length) rejected.push(`${m.name} (${why.join(", ")})`);
      else if (!dupe && ok.length < PER_SLOT && m.ingredients.length && m.steps.length) ok.push(tidy(m));
    }
  }
  if (ok.length < MIN_SLOT) throw new Error(`Only ${ok.length} safe ${slot} dishes. Rejected: ${rejected.join("; ") || "none"}`);
  return ok;
}

// Slots are generated in parallel for speed, so the same dish can come back twice; later slots drop repeats.
export async function generateLibrary(p: PlanInput, ask = askJson): Promise<Library> {
  const lists = await Promise.all(SLOTS.map((s) => generateSlot(s, p, ask)));
  const seen = new Set<string>();
  const key = (m: Meal) => m.name.toLowerCase().replace(/[^a-z0-9]/g, "");
  return Object.fromEntries(
    SLOTS.map((s, i) => {
      const fresh = lists[i].filter((m) => !seen.has(key(m)));
      const keep = fresh.length >= MIN_SLOT ? fresh : lists[i];
      keep.forEach((m) => seen.add(key(m)));
      return [s, keep];
    }),
  ) as Library;
}
