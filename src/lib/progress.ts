import type { MonthPlan } from "./month";
import { SLOTS, type Slot } from "./numbers";

// Real numbers for the end-of-trial screen. Never a promise, only what the person actually did.
export function trialStats(plan: Pick<MonthPlan, "library" | "schedule" | "targets">, eaten: Record<number, Slot[]>, days = 3) {
  let ticked = 0, fullDays = 0, proteinDays = 0;
  for (let d = 0; d < days; d++) {
    const done = eaten[d] ?? [];
    ticked += done.length;
    if (SLOTS.every((s) => done.includes(s))) fullDays++;
    const protein = done.reduce((a, s) => a + plan.library[s][plan.schedule[d][s]].protein_g, 0);
    if (protein >= 0.9 * plan.targets.protein) proteinDays++;
  }
  return { ticked, total: days * SLOTS.length, fullDays, proteinDays };
}
