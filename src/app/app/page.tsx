import { redirect } from "next/navigation";
import { Today } from "@/components/today";
import type { MonthPlan } from "@/lib/month";
import type { Slot } from "@/lib/numbers";
import type { Profile } from "@/lib/profile";
import { currentUser } from "@/lib/supabase/server";
import { addDays, daysBetween, localDate, trial } from "@/lib/time";
import { swapMeal, toggleMeal } from "./actions";

export default async function TodayPage() {
  const { supabase, user } = await currentUser();
  if (!user) redirect("/start");
  const [{ data: profile }, { data: plan }, { data: sub }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle<Profile>(),
    supabase.from("month_plans").select("*").order("starts_on", { ascending: false }).limit(1).maybeSingle<MonthPlan>(),
    supabase.from("subscriptions").select("status").maybeSingle<{ status: string }>(),
  ]);
  if (!profile || !plan) redirect("/start");

  const today = daysBetween(plan.starts_on, localDate(profile.timezone));
  const { data: logs } = await supabase
    .from("meal_logs")
    .select("day, slot")
    .gte("day", plan.starts_on)
    .lte("day", addDays(plan.starts_on, 29));
  const eaten: Record<number, Slot[]> = {};
  for (const l of logs ?? []) (eaten[daysBetween(plan.starts_on, l.day)] ??= []).push(l.slot as Slot);

  const paid = sub?.status === "active" || sub?.status === "trialing";
  const t = trial(profile.trial_started_at);
  return (
    <Today plan={plan} today={today} mealTimes={profile.meal_times} eaten={eaten}
      trialLeft={paid ? null : t.active ? 4 - t.day : 0} actions={{ toggleMeal, swapMeal }} />
  );
}
