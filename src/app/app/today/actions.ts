"use server";

import { z } from "zod";
import type { MonthPlan } from "@/lib/month";
import type { Slot } from "@/lib/numbers";
import { currentUser } from "@/lib/supabase/server";
import { addDays } from "@/lib/time";

const Pick = z.object({
  planId: z.uuid(),
  day: z.number().int().min(0).max(29),
  slot: z.enum(["breakfast", "lunch", "snack", "dinner"]),
});

async function load(raw: unknown, columns: string) {
  const { planId, day, slot } = Pick.parse(raw);
  const { supabase, user } = await currentUser();
  if (!user) throw new Error("Signed out");
  // RLS limits this to the user's own plans.
  const { data: plan, error } = await supabase.from("month_plans").select(columns).eq("id", planId).single();
  if (error || !plan) throw new Error("Plan not found");
  return { supabase, user, plan: plan as unknown as MonthPlan, day, slot, planId };
}

export async function toggleMeal(planId: string, day: number, slot: Slot, eaten: boolean) {
  const { supabase, user, plan } = await load({ planId, day, slot }, "starts_on");
  const row = { user_id: user.id, day: addDays(plan.starts_on, day), slot };
  const { error } = eaten
    ? await supabase.from("meal_logs").upsert(row)
    : await supabase.from("meal_logs").delete().match(row);
  if (error) throw new Error("Couldn't save");
}

// The member picks the dish from the same slot of their own plan.
export async function swapMeal(planId: string, day: number, slot: Slot, to: number) {
  const { supabase, user, plan } = await load({ planId, day, slot }, "starts_on, library, schedule");
  if (!Number.isInteger(to) || to < 0 || to >= plan.library[slot].length) throw new Error("No such dish");
  const schedule = plan.schedule.map((d, i) => (i === day ? { ...d, [slot]: to } : d));
  const { error } = await supabase.from("month_plans").update({ schedule }).eq("id", planId);
  if (error) throw new Error("Couldn't swap");
  // A swapped-in dish hasn't been eaten yet.
  await supabase.from("meal_logs").delete().match({ user_id: user.id, day: addDays(plan.starts_on, day), slot });
}
