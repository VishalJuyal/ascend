import type { SupabaseClient } from "@supabase/supabase-js";
import { SLOTS, targets, type Slot } from "./numbers";
import { generateLibrary, type Library } from "./plan";
import { bodyOf, type Profile } from "./profile";
import { buildSchedule, type Schedule } from "./schedule";

// A row of public.month_plans.
export type MonthPlan = {
  id: string;
  starts_on: string;
  library: Library;
  schedule: Schedule;
  targets: ReturnType<typeof targets>;
};

const counts = (lib: Library) => Object.fromEntries(SLOTS.map((s) => [s, lib[s].length])) as Record<Slot, number>;

// Builds and saves a 30-day plan. Pass `library` to keep last month's dishes in a new order.
export async function createMonthPlan(
  supabase: SupabaseClient,
  profile: Profile,
  startsOn: string,
  opts: { library?: Library; avoid?: string[] } = {},
) {
  const t = targets(bodyOf(profile), profile.goal);
  const library =
    opts.library ??
    (await generateLibrary({
      goal: profile.goal, diet: profile.diet, allergies: profile.allergies, cuisine: profile.cuisine,
      kcal: t.kcal, protein: t.protein, avoid: opts.avoid,
    }));
  const schedule = buildSchedule(counts(library), 30, Math.floor(Math.random() * 2 ** 31));
  const { data, error } = await supabase
    .from("month_plans")
    .insert({ user_id: profile.id, starts_on: startsOn, library, schedule, targets: t })
    .select()
    .single();
  if (error) throw error;
  return data as MonthPlan;
}
