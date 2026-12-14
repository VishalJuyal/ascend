"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentUser } from "@/lib/supabase/server";
import { localDate } from "@/lib/time";

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const Details = z.object({
  name: z.string().trim().max(60),
  breakfast: hhmm, lunch: hhmm, snack: hhmm, dinner: hhmm,
  workout_days: z.coerce.number().int().min(3).max(7),
  workout_time: hhmm,
});

export async function saveBasics(_: unknown, form: FormData) {
  const parsed = Details.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Please check the name and times.", ok: false };
  const { name, workout_days, workout_time, ...meal_times } = parsed.data;
  const { supabase, user } = await currentUser();
  if (!user) return { error: "You're signed out.", ok: false };
  const { error } = await supabase.from("profiles").update({ name: name || null, meal_times, workout_days, workout_time }).eq("id", user.id);
  if (error) return { error: "Couldn't save. Please try again.", ok: false };
  revalidatePath("/app", "layout");
  return { error: "", ok: true };
}

/** Today's weigh-in, in the member's own timezone. A second one the same day replaces the first. */
export async function logWeight(_: unknown, form: FormData) {
  const { supabase, user } = await currentUser();
  if (!user) return { error: "You're signed out.", ok: false };
  const kg = z.coerce.number().min(35).max(250).safeParse(form.get("kg"));
  if (!kg.success) return { error: "Enter a weight between 35 and 250 kg.", ok: false };
  const { data: profile } = await supabase.from("profiles").select("timezone").eq("id", user.id).single();
  if (!profile) return { error: "Couldn't save. Please try again.", ok: false };
  const { error } = await supabase.from("weight_logs").upsert({ user_id: user.id, day: localDate(profile.timezone), weight_kg: Math.round(kg.data * 10) / 10 });
  if (error) return { error: "Couldn't save. Please try again.", ok: false };
  revalidatePath("/app/me");
  return { error: "", ok: true };
}
