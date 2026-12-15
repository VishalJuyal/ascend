import { redirect } from "next/navigation";
import { cache } from "react";
import type { Expert } from "./experts";
import type { Food } from "./food";
import type { MonthPlan } from "./month";
import type { Slot } from "./numbers";
import { access, isFreeEmail, isSalesEmail, type Sub } from "./plans";
import { googleEmail, type Profile } from "./profile";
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
    // newest first: rebuilding on the day a plan started makes a second plan with the same starts_on
    supabase.from("month_plans").select("*").order("starts_on", { ascending: false }).order("created_at", { ascending: false }).limit(1).maybeSingle<MonthPlan>(),
    supabase.from("subscriptions").select("plan, status, current_period_end, stripe_customer_id").maybeSingle(),
    supabase.from("experts").select("id").eq("user_id", user.id).maybeSingle(), // experts who also follow a plan get a way to their app
  ]);
  failed(rows.find((r) => r.error)?.error);
  const [{ data: profile }, { data: plan }, { data: row }, { data: expert }] = rows;
  // A gift is the one subscription without a Stripe customer (the sign-in callback writes it); it ends as soon as their
  // email leaves FREE_ACCESS_EMAILS, not at their next sign-in.
  const sub = row && !row.stripe_customer_id && !isFreeEmail(googleEmail(user)) ? null : row;
  // Experts don't need a meal plan: their app is /app/expert.
  if (!profile || !plan) redirect(expert ? "/app/expert/calls" : "/start");

  const date = localDate(profile.timezone);
  // The plan's month, plus the 5 weeks before today for Progress (a new month starts a new plan).
  const from = [plan.starts_on, addDays(date, -34)].sort()[0];
  const [{ data: logs, error }, { data: foods, error: foodsError }] = await Promise.all([
    supabase.from("meal_logs").select("day, slot").gte("day", from).lte("day", addDays(plan.starts_on, 29)),
    // photo meals counted as eaten this month (rows without a day are scans they didn't count)
    supabase.from("food_logs").select("id, day, slot, name, kcal, protein_g").gte("day", plan.starts_on).lte("day", addDays(plan.starts_on, 29)).order("id"),
  ]);
  failed(error ?? foodsError);
  const eaten: Record<number, Slot[]> = {}; // by plan day
  const mealsByDate: Record<string, Slot[]> = {};
  for (const l of logs ?? []) {
    (mealsByDate[l.day] ??= []).push(l.slot as Slot);
    if (l.day >= plan.starts_on) (eaten[daysBetween(plan.starts_on, l.day)] ??= []).push(l.slot as Slot);
  }

  return {
    supabase, user, profile, plan, sub, eaten, mealsByDate, date, isExpert: !!expert, foods: (foods ?? []) as Food[],
    today: daysBetween(plan.starts_on, date),
    access: access(profile, sub as Sub),
  };
});

// An expert's own screens: their experts row, fetched once per request. Everyone else goes to the apply page.
// hasPlan: they also follow a meal plan, so their expert tabs offer a way back to it.
export const expertData = cache(async () => {
  const { supabase, user } = await currentUser();
  if (!user || user.is_anonymous) redirect("/experts/apply");
  const [{ data: expert, error }, { count: plans }] = await Promise.all([
    supabase.from("experts").select("*").eq("user_id", user.id).maybeSingle<Expert>(),
    supabase.from("month_plans").select("id", { count: "exact", head: true }),
  ]);
  failed(error);
  if (!expert) redirect("/experts/apply");
  return { supabase, user, expert, hasPlan: !!plans };
});

// The sales team (SALES_EMAILS, by Google email), or null. Checked in the leads page and in every leads action.
export async function salesUser() {
  const { user } = await currentUser();
  return user && isSalesEmail(googleEmail(user)) ? user : null;
}
