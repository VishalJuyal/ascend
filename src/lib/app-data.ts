import { redirect } from "next/navigation";
import { cache } from "react";
import type { MonthPlan } from "./month";
import type { Slot } from "./numbers";
import { access, type Sub } from "./plans";
import type { Profile } from "./profile";
import { currentUser } from "./supabase/server";
import { addDays, daysBetween, localDate } from "./time";

// A failed query must not look like "no profile": that would send people back to sign-up. error.tsx offers Try again.
function failed(error: { message: string } | null | undefined) {
  if (error) throw new Error(error.message);
}

// Everything a signed-in screen needs, fetched once per request.
export const appData = cache(async () => {
  const { supabase, user } = await currentUser();
  if (!user) redirect("/start");
  const rows = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle<Profile>(),
    supabase.from("month_plans").select("*").order("starts_on", { ascending: false }).limit(1).maybeSingle<MonthPlan>(),
    supabase.from("subscriptions").select("plan, status, current_period_end, stripe_customer_id").maybeSingle(),
  ]);
  failed(rows.find((r) => r.error)?.error);
  const [{ data: profile }, { data: plan }, { data: sub }] = rows;
  if (!profile || !plan) redirect("/start");

  const { data: logs, error } = await supabase
    .from("meal_logs")
    .select("day, slot")
    .gte("day", plan.starts_on)
    .lte("day", addDays(plan.starts_on, 29));
  failed(error);
  const eaten: Record<number, Slot[]> = {};
  for (const l of logs ?? []) (eaten[daysBetween(plan.starts_on, l.day)] ??= []).push(l.slot as Slot);

  return {
    supabase, user, profile, plan, sub, eaten,
    today: daysBetween(plan.starts_on, localDate(profile.timezone)),
    access: access(profile.trial_started_at, sub as Sub),
  };
});
