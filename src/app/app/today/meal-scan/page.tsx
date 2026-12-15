import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { appData } from "@/lib/app-data";
import { MEAL_LIMIT } from "@/lib/chat";
import { likelySlot } from "@/lib/food";
import { SLOTS } from "@/lib/numbers";
import { localMinutes } from "@/lib/time";
import { MealScan } from "../_components/meal-scan";

export const metadata: Metadata = { title: "Snap your meal" };

const dayAgo = () => new Date(Date.now() - 86_400_000).toISOString();

// A photo of what they're eating: Ascend AI estimates it, and they can count it on Today in place of a planned meal or
// as an extra. Opened from Today and from Ascend AI's camera button.
export default async function MealScanPage() {
  const { supabase, profile, plan, eaten, foods, today, date, access } = await appData();
  if (access.locked || today < 0 || today > 29) redirect("/app/today");
  const { count } = await supabase.from("food_logs").select("id", { count: "exact", head: true }).gte("created_at", dayAgo());
  const ticked = eaten[today] ?? [];
  // What each meal on today's plan is now: the planned dish, or a photo meal already eaten in its place.
  const meals = SLOTS.map((slot) => {
    const dish = plan.library[slot][plan.schedule[today][slot]];
    const photo = foods.find((f) => f.day === date && f.slot === slot);
    return { slot, name: photo?.name ?? dish.name, kcal: photo?.kcal ?? dish.kcal, ticked: ticked.includes(slot) };
  });
  return (
    <MealScan meals={meals} pick={likelySlot(profile.meal_times, ticked, localMinutes(profile.timezone))}
      left={Math.max(0, MEAL_LIMIT - (count ?? 0))} limit={MEAL_LIMIT} />
  );
}
