"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createMonthPlan } from "@/lib/month";
import { ProfileInput, type Profile } from "@/lib/profile";
import { admin, db } from "@/lib/supabase/server";
import { localDate } from "@/lib/time";

export async function startPlan(raw: unknown, ref?: string): Promise<{ error: string }> {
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

  const row = {
    id: user.id, name: p.name, sex: p.sex, age: p.age, height_cm: p.heightCm, weight_kg: p.weightKg, activity: p.activity,
    goal: p.goal, diet: p.diet, allergies: p.allergies, workout_days: p.workoutDays, workout_place: p.workoutPlace, timezone: p.timezone,
  };
  // The plan first, then the details: if the planner is busy, a changed diet or allergy isn't saved over a plan that
  // still has the old food in it.
  try {
    await createMonthPlan(supabase, row as Profile, localDate(p.timezone));
  } catch (e) {
    console.error("plan generation failed", e);
    return { error: "Our meal planner is busy right now. Please try again in a moment." };
  }
  const { error } = await supabase.from("profiles").upsert(row);
  if (error) return { error: "We couldn't save your details. Please try again." };
  await creditExpert(user.id, ref);
  redirect("/app/today");
}

// Someone who signed up through an expert's or creator's page becomes their member: 7 free days instead of 3, that expert
// shows first on the Experts tab and earns 20% of the first paid month. Set once, never by the user (neither column is granted).
async function creditExpert(userId: string, ref?: string) {
  const id = z.uuid().safeParse(ref);
  if (!id.success) return;
  const db = admin();
  const { data: e } = await db.from("experts").select("user_id").eq("id", id.data).eq("verified", true).maybeSingle();
  if (e && e.user_id !== userId) await db.from("profiles").update({ referred_by: id.data, trial_days: 7 }).eq("id", userId).is("referred_by", null);
}
