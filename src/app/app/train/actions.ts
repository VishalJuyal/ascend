"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { askJson, VISION_MODELS } from "@/lib/ai";
import { appData } from "@/lib/app-data";
import { currentUser } from "@/lib/supabase/server";
import { canCheck, EXERCISES, PLACES } from "@/lib/workouts";

const DAILY_LIMIT = 5; // checks in 24 hours: each one sends a few images to the AI
const Input = z.object({
  exercise: z.string().refine(canCheck),
  reps: z.number().int().min(0).max(500).nullable(), // null: a hold or carry, timed rather than counted
  seconds: z.number().min(0).max(600),
  frames: z.array(z.string().max(200_000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/)).min(1).max(8),
});
const Verdict = z.object({
  visible: z.boolean(),
  score: z.number(),
  headline: z.string(),
  good: z.array(z.string()),
  fixes: z.array(z.string()),
  safety: z.string(),
});
export type FormVerdict = z.infer<typeof Verdict>;

/** The AI coach's look at a set, from a few still frames the phone took out of the video (the video stays there). */
export async function checkForm(raw: z.input<typeof Input>): Promise<FormVerdict | { error: "limit" | "locked" | "failed" }> {
  const input = Input.safeParse(raw);
  if (!input.success) return { error: "failed" };
  const { supabase, user, access } = await appData();
  if (access.locked) return { error: "locked" };
  const done = await supabase.from("form_checks").select("id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 86_400_000).toISOString());
  if (done.error) return { error: "failed" };
  if ((done.count ?? 0) >= DAILY_LIMIT) return { error: "limit" };

  const { exercise, reps, seconds, frames } = input.data;
  const e = EXERCISES[exercise as keyof typeof EXERCISES];
  const prompt = `You are an experienced strength coach. A member filmed one set of ${e.name} (it works the ${e.muscles.join(", ").toLowerCase()}) and wants to know if their form is right.
The ${frames.length} images are still frames from that video, in time order, each cropped around the person${reps ? `: the start and the far end of a few of the ${reps} reps the app counted` : ""}. The set took about ${Math.round(seconds)} seconds.
Judge only what the frames show. Talk to them as "you", kindly, in plain everyday English: short sentences, no jargon, no em dashes.
- visible: false only if no frame shows the moving parts of the body, or the person clearly does a different movement (squats when the set should be lateral raises). A blurry or covered frame is fine when others are clear. Equipment never makes it false: a squat with dumbbells or no weight still counts for a barbell squat. Score the movement, not the equipment: if the equipment differs, say so in one fix, but don't take points off for it.
- score: their form out of 100. 90 or more: textbook. 75 to 89: good, with small fixes. 60 to 74: needs work. Under 60: risky or far off. 0 if not visible.
- headline: 2 to 5 words about the set, like "Strong, steady set" or "Good depth, slow down".
- good: 1 or 2 things they do well.
- fixes: 1 to 3 changes that matter most, most important first, each one short sentence they can use on the next set.
- safety: one sentence if something they do risks an injury, otherwise an empty string.
If it's not visible, the headline says what went wrong (like "Can't see your legs" or "That looks like squats"), good is empty, and the fixes say how to film it (phone at hip height, from the side, whole body in view).`;
  let v: FormVerdict;
  try {
    v = await askJson(prompt, Verdict, "form_check", { images: frames, temperature: 0.3, models: VISION_MODELS });
  } catch (err) {
    console.error("Form check didn't answer", err);
    return { error: "failed" };
  }
  const verdict: FormVerdict = {
    visible: v.visible,
    score: v.visible ? Math.round(Math.min(100, Math.max(0, v.score))) : 0,
    headline: v.headline.slice(0, 60),
    good: v.visible ? v.good.slice(0, 2).map((s) => s.slice(0, 200)) : [],
    fixes: v.fixes.slice(0, 3).map((s) => s.slice(0, 200)),
    safety: v.safety.slice(0, 240),
  };
  // Counted once it has an answer, so a failed try doesn't use up a check.
  const saved = await supabase.from("form_checks").insert({ user_id: user.id, exercise, score: verdict.visible ? verdict.score : null });
  if (saved.error) console.error("Form check not counted", saved.error);
  return verdict;
}

/** The Train tab's gym or home switch. Today's workout, its reminder and Ascend AI follow it. */
export async function setWorkoutPlace(raw: string) {
  const place = z.enum(PLACES).safeParse(raw);
  const { supabase, user } = await currentUser();
  if (!place.success || !user) return;
  const { error } = await supabase.from("profiles").update({ workout_place: place.data }).eq("id", user.id);
  if (error) console.error("Workout place not saved", error);
  revalidatePath("/app", "layout");
}
