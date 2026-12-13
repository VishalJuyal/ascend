"use server";

import { redirect } from "next/navigation";
import { createMonthPlan } from "@/lib/month";
import { ProfileInput, type Profile } from "@/lib/profile";
import { db } from "@/lib/supabase/server";
import { localDate } from "@/lib/time";

export async function startPlan(raw: unknown): Promise<{ error: string }> {
  const parsed = ProfileInput.safeParse(raw);
  if (!parsed.success) return { error: "Some details look off. Please check them and try again." };
  const p = parsed.data;

  const supabase = await db();
  let user = (await supabase.auth.getUser()).data.user;
  if (!user) {
    // The 3-day trial needs no email: an anonymous account that can be upgraded later.
    const { data, error } = await supabase.auth.signInAnonymously();
    if (error || !data.user) return { error: "We couldn't start your free trial. Please try again." };
    user = data.user;
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .upsert({
      id: user.id, sex: p.sex, age: p.age, height_cm: p.heightCm, weight_kg: p.weightKg, activity: p.activity,
      goal: p.goal, diet: p.diet, allergies: p.allergies, workout_days: p.workoutDays, timezone: p.timezone,
    })
    .select()
    .single();
  if (error) return { error: "We couldn't save your details. Please try again." };
  const googleName = user.user_metadata?.full_name ?? user.user_metadata?.name;
  if (googleName && !profile.name) await supabase.from("profiles").update({ name: googleName }).eq("id", user.id);

  try {
    await createMonthPlan(supabase, profile as Profile, localDate(p.timezone));
  } catch (e) {
    console.error("plan generation failed", e);
    return { error: "Our meal planner is busy right now. Please try again in a moment." };
  }
  redirect("/app");
}
