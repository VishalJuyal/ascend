// Meal photos counted as eaten: the sums Today's meters, Ascend AI and the end-of-trial screen share. The scan itself
// (prompt and schema) is in chat.ts with Ascend AI's other prompts. No server code here: Today and the scan page use it.
import type { MonthPlan } from "./month";
import { SLOTS, type Slot } from "./numbers";
import { type MealTimes, toMinutes } from "./time";

/** One food or drink the AI saw on the plate, for one serving as photographed. */
export type Item = { name: string; portion: string; kcal: number; protein_g: number; carbs_g: number; fat_g: number };

/** A photo meal counted as eaten (a row of public.food_logs with a day). slot: the planned meal it replaced; null for an extra. */
export type Food = { id: number; day: string; slot: Slot | null; name: string; kcal: number; protein_g: number };

export const SERVINGS = [0.5, 1, 1.5, 2]; // "How much did you eat?"

/** What the member ate of a scan: the items they kept, times how much of it they ate. */
export function totals(items: Item[], servings = 1, dropped: number[] = []) {
  const kept = items.filter((_, i) => !dropped.includes(i));
  const sum = (k: "kcal" | "protein_g" | "carbs_g" | "fat_g") => Math.round(kept.reduce((a, x) => a + x[k], 0) * servings);
  return { kcal: sum("kcal"), protein_g: sum("protein_g"), carbs_g: sum("carbs_g"), fat_g: sum("fat_g") };
}

/** What a day's eating adds up to: each ticked meal (or the photo meal eaten in its place) plus photo extras.
 * day: index in the plan; foods: that day's photo meals. */
export function dayTotals(plan: Pick<MonthPlan, "library" | "schedule">, day: number, ticked: Slot[], foods: Pick<Food, "slot" | "kcal" | "protein_g">[]) {
  const row = plan.schedule[day];
  const eaten = [
    ...ticked.map((s) => foods.find((f) => f.slot === s) ?? (row ? plan.library[s][row[s]] : null)),
    ...foods.filter((f) => !f.slot),
  ].filter((m) => m != null);
  return { kcal: eaten.reduce((a, m) => a + m.kcal, 0), protein: eaten.reduce((a, m) => a + m.protein_g, 0) };
}

/** The meal a photo taken now most likely is: the unticked one whose time is nearest. null when all are ticked (an extra). */
export function likelySlot(times: MealTimes, ticked: Slot[], minutes: number): Slot | null {
  const open = SLOTS.filter((s) => !ticked.includes(s));
  const gap = (s: Slot) => Math.abs(toMinutes(times[s]) - minutes);
  return open.length ? open.reduce((a, s) => (gap(s) < gap(a) ? s : a)) : null;
}
