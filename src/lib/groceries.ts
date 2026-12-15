import type { MonthPlan } from "./month";
import { SLOTS } from "./numbers";

// What to buy for a stretch of the plan: every scheduled dish's ingredients, added up by item and unit. Weight or
// volume wins when a quantity has one ("2 slices (60 g)" adds 60 g), since that's what adds up across dishes.
export type GroceryLine = { item: string; amount: string; aisle: string };
type Amount = { n: number; unit: string };

const COUNT: Record<string, string> = {
  tbsp: "tbsp", tsp: "tsp", pinch: "pinch", piece: "piece", pieces: "piece", medium: "piece", large: "piece", small: "piece",
  slice: "slice", slices: "slice", clove: "clove", cloves: "clove", can: "can", cans: "can",
};
const SMALL = new Set(["tsp", "pinch"]); // spices and the like: most kitchens have them
const ML: Record<string, number> = { ml: 1, g: 1, tbsp: 15, tsp: 5 }; // near enough for a shopping list

// One key per thing to buy: "onion, chopped", "Onions" and "large onion" are all "onion"; "lean ground turkey" is
// "ground turkey", "whey or casein protein powder" is "whey protein powder", "dried oregano" is "oregano".
const keyOf = (name: string) =>
  name.toLowerCase().replace(/wholegrain/g, "whole grain").replace(/^((plain|boiled|fresh|large|small|medium|chopped|sliced|diced|lean|low fat|light|skim|unsweetened) )+|^whole (?=eggs?$)/, "")
    .replace(/ or [a-z]+/, "").replace(/black pepper/, "pepper").replace(/^dried (?=(oregano|basil|thyme|rosemary|parsley|dill|mint|sage)$)/, "")
    .replace(/(protein|isolate) powder$/, "$1").replace(/ (unsweetened|sticks|grated|chunks|florets|light|dry weight|\d+ percent)$/, "")
    .replace(/(ch|sh|x|o)es$|ies$|([^su])s$/, (m, es, s) => (es ? es : s ? s : "y"));
// Shops sell rice and pasta dry: cooked, they weigh about 3 (rice, quinoa) or 2.5 (pasta, noodles) times as much.
const DRY: [RegExp, number][] = [[/rice|quinoa|couscous|millet|barley/, 3], [/pasta|noodle|spaghetti|macaroni/, 2.5]];
const NOT_BOUGHT = /^(ice|ice cubes?|(hot |cold |warm )?water)$/i;

// Where it sits in a shop, so the list reads in the order you walk it. The first match wins: "canned tomatoes" is in
// the pantry, "tomatoes" with fruit and vegetables.
const AISLES: [string, RegExp][] = [
  ["Frozen", /frozen/],
  ["Pantry", /canned|tinned|dried|\bdry\b|stock|broth|powder|sauce|paste|(nut|almond|peanut|seed) butter|vinegar|\boil\b|honey|syrup|jam/],
  ["Meat, fish and tofu", /chicken|beef|turkey|pork|lamb|mutton|fish|salmon|tuna|shrimp|prawn|\bcod\b|sardine|mackerel|tofu|tempeh|seitan/],
  ["Dairy and eggs", /milk|yogh?urt|curd|cheese|paneer|\bbutter\b|cream|\beggs?\b|ghee|kefir/],
  ["Bread and grains", /bread|toast|\boats?\b|rice|quinoa|pasta|noodle|couscous|flour|tortilla|wrap|roti|atta|poha|cereal|granola|bagel|pita/],
  ["Fruit and vegetables", /apple|banana|berr|lemon|lime|orange|mango|avocado|tomato|onion|garlic|ginger|bell pepper|spinach|broccoli|cabbage|carrot|celery|cucumber|lettuce|mushroom|potato|radish|\bpeas?\b|beans?|zucchini|courgette|kale|coriander|cilantro|parsley|\bmint\b|basil|chil+i|cauliflower|gourd|okra|eggplant|brinjal|squash|pumpkin|corn|grape|kiwi|\bpears?\b|melon|pomegranate|papaya|dates?\b|sprout|leaves|greens|herbs/],
];
const ORDER = ["Fruit and vegetables", "Meat, fish and tofu", "Dairy and eggs", "Bread and grains", "Frozen", "Pantry"];
export const aisleOf = (name: string) => AISLES.find(([, re]) => re.test(name.toLowerCase()))?.[0] ?? "Pantry";

/** "200 g" → 200 g, "1 tbsp (15 ml)" → 15 ml, "1/2 tsp" → 0.5 tsp, "to taste" → null. */
export function amountOf(qty: string): Amount | null {
  const q = qty.toLowerCase().trim();
  const metric = /(\d+(?:\.\d+)?)\s*(kg|g|ml|l)\b/.exec(q);
  if (metric) {
    const n = Number(metric[1]);
    return metric[2] === "kg" ? { n: n * 1000, unit: "g" } : metric[2] === "l" ? { n: n * 1000, unit: "ml" } : { n, unit: metric[2] };
  }
  const m = /^(half|\d+(?:\.\d+)?(?:\/\d+)?)\s*([a-z]*)/.exec(q);
  if (!m) return null;
  const [a, b] = m[1].split("/").map(Number);
  return { n: m[1] === "half" ? 0.5 : b ? a / b : a, unit: COUNT[m[2]] ?? "piece" };
}

const big = (n: number, unit: string, large: string) =>
  n >= 1000 ? `${Math.round(n / 100) / 10} ${large}` : `${Math.ceil(n / 5) * 5} ${unit}`;
function show({ n, unit }: Amount) {
  if (unit === "g") return big(n, "g", "kg");
  if (unit === "ml") return big(n, "ml", "l");
  const k = Math.ceil(n * 2) / 2; // to the half: "1.5 tbsp", "3 pieces"
  if (unit === "piece") return String(Math.ceil(n));
  if (unit === "pinch") return k > 1 ? `${k} pinches` : "a pinch";
  return `${k} ${unit}${k > 1 && unit !== "tbsp" && unit !== "tsp" ? "s" : ""}`;
}

/** The plan's dishes from day `from` for `days` days: what to buy (by aisle, then name), and the small amounts to check
 * you have. */
export function groceries(plan: Pick<MonthPlan, "library" | "schedule">, from: number, days: number) {
  const items = new Map<string, { name: string; amounts: Map<string, number>; small: boolean }>();
  for (let d = from; d < Math.min(from + days, plan.schedule.length); d++) {
    for (const slot of SLOTS) {
      for (const { item, qty } of plan.library[slot][plan.schedule[d][slot]].ingredients) {
        let name = item.replace(/\s*\(.*?\)|,.*$/g, "").trim();
        if (!name || NOT_BOUGHT.test(name)) continue;
        let a = amountOf(qty);
        const cooked = /^cooked /i.test(name) && DRY.find(([re]) => re.test(name.toLowerCase()));
        if (cooked) {
          name = name.replace(/^cooked /i, ""); // what's bought, by its dry weight
          if (a?.unit === "g") a = { n: a.n / cooked[1], unit: "g" };
        }
        const it = items.get(keyOf(name)) ?? { name, amounts: new Map(), small: true };
        if (name.length < it.name.length) it.name = name; // the plainest name: "Eggs", not "Boiled eggs"
        if (a) it.amounts.set(a.unit, (it.amounts.get(a.unit) ?? 0) + a.n);
        it.small &&= !a || SMALL.has(a.unit);
        items.set(keyOf(name), it);
      }
    }
  }
  const line = (it: { name: string; amounts: Map<string, number> }): GroceryLine => {
    // Spoons and grams of one thing make one amount, in its weight or volume if it has one: "205 ml" of oil.
    const metric = it.amounts.has("ml") ? "ml" : it.amounts.has("g") ? "g" : null;
    const all = [...it.amounts].map(([unit, n]) => (metric && ML[unit] ? { unit: metric, n: n * ML[unit] } : { unit, n }));
    const merged = Object.entries(Object.groupBy(all, (a) => a.unit)).map(([unit, as]) => ({ unit, n: as!.reduce((t, a) => t + a.n, 0) }));
    return { item: it.name[0].toUpperCase() + it.name.slice(1), amount: merged.map(show).join(" + "), aisle: aisleOf(it.name) };
  };
  const all = [...items.values()].sort((a, b) => a.name.localeCompare(b.name));
  const buy = all.filter((i) => !i.small).map(line).sort((a, b) => ORDER.indexOf(a.aisle) - ORDER.indexOf(b.aisle));
  return { buy, check: all.filter((i) => i.small).map(line) };
}
