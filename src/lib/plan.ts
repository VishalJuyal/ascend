import { z } from "zod";
import { askJson } from "./ai";
import { problems, type Allergy, type Diet } from "./food-rules";
import { SLOTS, slotTargets, type Goal, type Slot } from "./numbers";

// What the AI writes: every ingredient with its own nutrition, so each dish's numbers are added up in code from what's
// in it, not written to match the target.
const Draft = z.object({
  name: z.string(),
  prep_min: z.number(),
  ingredients: z.array(z.object({ item: z.string(), qty: z.string(), kcal: z.number(), protein_g: z.number(), carbs_g: z.number(), fat_g: z.number() })),
  steps: z.array(z.string()),
});
export type Draft = z.infer<typeof Draft>;
export type Meal = {
  name: string; kcal: number; protein_g: number; carbs_g: number; fat_g: number; prep_min: number;
  ingredients: { item: string; qty: string }[]; steps: string[];
};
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
  beef: "beef and veal",
  pork: "pork and anything made from it (bacon, ham, sausage, gelatin, lard)",
  alcohol: "alcohol, also in cooking (wine, beer, spirits, mirin)",
  root_veg: "onion, garlic, potatoes, carrots, ginger and every other root vegetable (Jain)",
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
    p.allergies.length ? `- Allergies and foods they avoid, never use: ${p.allergies.map((a) => ALLERGY_TEXT[a]).join("; ")}.` : "",
    `- Size each one for about ${t.kcal} kcal and at least ${t.protein} g protein: pick the ingredient amounts that get there. Goal: ${GOAL_TEXT[p.goal]}.`,
    "- Everyday grocery ingredients with metric quantities (g, ml, tbsp, pieces): item is just the food ('Firm tofu'), qty the amount ('250 g'). 3 to 6 short steps. Realistic prep minutes.",
    "- For every ingredient give its kcal, protein, carbs and fat for that exact amount, from standard food tables (2 large eggs: about 140 kcal and 12 g protein). The app adds them up, so never nudge them towards the target.",
    `- Make them clearly different from each other${avoid.length ? ` and from: ${avoid.join("; ")}` : ""}.`,
    rejected.length ? `- These broke the rules above, do not repeat them: ${rejected.join("; ")}.` : "",
    "- Vary the main protein: no single protein source in more than 2 of them.",
    "- Use the dish's common name, like 'Greek yogurt bowl' or 'Lentil soup', in sentence case (max 5 words, no stacked adjectives).",
  ]
    .filter(Boolean)
    .join("\n");
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Adds up a dish from its ingredients, and trusts protein/carbs/fat over a calorie sum that doesn't match them.
export function tidy(d: Draft): Meal {
  const sum = (k: "kcal" | "protein_g" | "carbs_g" | "fat_g") => d.ingredients.reduce((a, i) => a + Math.max(0, i[k]), 0);
  const [kcalSum, protein, carbs, fat] = [sum("kcal"), sum("protein_g"), sum("carbs_g"), sum("fat_g")];
  const fromMacros = 4 * protein + 4 * carbs + 9 * fat;
  const kcal = Math.abs(fromMacros - kcalSum) > 0.15 * fromMacros ? fromMacros : kcalSum;
  const r = Math.round;
  return {
    name: d.name.trim().replace(/[\u2010\u2011]/g, "-").replace(/^\p{Ll}/u, (c) => c.toUpperCase()), // "tofu sheet‑pan" → "Tofu sheet-pan"
    kcal: r(kcal / 5) * 5,
    protein_g: r(protein),
    carbs_g: r(carbs),
    fat_g: r(fat),
    prep_min: Math.max(1, r(d.prep_min)),
    // "Firm tofu, 250 g" with qty "250 g" reads twice in the recipe
    ingredients: d.ingredients.map(({ item, qty }) => ({ item: item.trim().replace(new RegExp(`[,(\\s]+${esc(qty.trim())}\\)?$`, "i"), ""), qty })),
    steps: d.steps,
  };
}

const Batch = z.object({ meals: z.array(Draft) });

// Asks for 7 dishes, drops any that break an allergy or diet rule, and asks again (twice at most) for the rest. A safe
// dish whose added-up numbers miss the meal's target is asked for again too, but used if nothing closer comes back.
export async function generateSlot(slot: Slot, p: PlanInput, ask = askJson): Promise<Meal[]> {
  const t = slotTargets(p, slot);
  const miss = (m: Meal) =>
    m.protein_g < 0.8 * t.protein ? `${m.protein_g} g protein, needs at least ${t.protein}`
    : m.kcal < 0.75 * t.kcal || m.kcal > 1.3 * t.kcal ? `${m.kcal} kcal, aim for ${t.kcal}` : "";
  const gap = (m: Meal) => Math.abs(m.kcal - t.kcal) / t.kcal + Math.max(0, t.protein - m.protein_g) / t.protein;
  const ok: Meal[] = [];
  const near: Meal[] = [];
  const rejected: string[] = [];
  const has = (list: Meal[], name: string) => list.some((o) => o.name.toLowerCase() === name.trim().toLowerCase());
  for (let attempt = 0; attempt < 3 && ok.length < PER_SLOT; attempt++) {
    const avoid = [...(p.avoid ?? []), ...ok.map((m) => m.name)];
    const { meals } = await ask(prompt(slot, PER_SLOT - ok.length, p, avoid, rejected), Batch, "meals");
    for (const d of meals) {
      const why = problems(d, p.allergies, p.diet);
      if (why.length) rejected.push(`${d.name} (${why.join(", ")})`);
      else if (!has(ok, d.name) && d.ingredients.length && d.steps.length) {
        const m = tidy(d);
        const off = miss(m);
        if (!off) {
          if (ok.length < PER_SLOT) ok.push(m);
        } else {
          if (!has(near, m.name)) near.push(m);
          rejected.push(`${m.name} (${off})`);
        }
      }
    }
  }
  ok.push(...near.filter((m) => !has(ok, m.name)).sort((a, b) => gap(a) - gap(b)).slice(0, PER_SLOT - ok.length));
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
