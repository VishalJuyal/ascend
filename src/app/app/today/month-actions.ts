"use server";

import { redirect } from "next/navigation";
import { appData } from "@/lib/app-data";
import { createMonthPlan } from "@/lib/month";
import { SLOTS } from "@/lib/numbers";
import { localDate } from "@/lib/time";

// A month is over: same dishes in a fresh order, or new dishes that avoid last month's.
export async function nextMonth(keep: boolean) {
  const { supabase, profile, plan, access, today } = await appData();
  if (access.locked) redirect("/app/upgrade");
  if (today < 30) redirect("/app/today"); // a double tap after the first one already made the new month
  await createMonthPlan(supabase, profile, localDate(profile.timezone), keep
    ? { library: plan.library }
    : { avoid: SLOTS.flatMap((s) => plan.library[s].map((m) => m.name)) });
  redirect("/app/today");
}
