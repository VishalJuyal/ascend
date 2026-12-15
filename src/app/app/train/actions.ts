"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { askJson } from "@/lib/ai";
import { appData } from "@/lib/app-data";
import { PART_NAMES } from "@/lib/form";
import { admin, currentUser } from "@/lib/supabase/server";
import { addDays, localDate } from "@/lib/time";
import { canCheck, EXERCISES, PLACES, weekday } from "@/lib/workouts";

const DAILY_LIMIT = 5; // checks in 24 hours: each one sends a few images to the AI
// A set as Train's history keeps it on the server: what the phone measured and when the coach's stills were. Never the
// video or a picture; those stay on the phone (src/components/squat/kept.ts). Bounded to stay well under 100 kB.
const Moment = z.object({
  check: z.string().max(20), rep: z.number().int().nullable(), t: z.number(), label: z.string().max(120), fix: z.string().max(300),
  detail: z.string().max(300), joints: z.array(z.number().int()).max(40),
});
const SavedSet = z.object({
  exercise: z.object({ key: z.string().refine(canCheck), name: z.string().max(80), muscles: z.array(z.string().max(40)).max(8), video: z.string().max(20), dose: z.string().max(80) }),
  reps: z.number().int().min(0).max(500).nullable(), // null: a hold or carry, timed rather than counted
  seconds: z.number().min(0).max(600),
  report: z.object({
    measured: z.boolean(), wrong: z.string().max(400).nullable(), side: z.boolean(), count: z.number().int(), score: z.number().nullable(),
    best: z.number().int().nullable(), bestClean: z.boolean(), notes: z.array(z.string().max(400)).max(40), moments: z.array(Moment).max(30),
    reps: z.array(z.object({ n: z.number().int().nullable(), start: z.number(), end: z.number() })).max(300),
  }),
  shots: z.array(z.object({ t: z.number(), label: z.string().max(300) })).max(8),
});
const Input = z.object({
  set: SavedSet,
  // label: when in the video, and what was measured there
  frames: z.array(z.object({ url: z.string().max(200_000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/), label: z.string().max(300) })).min(1).max(8),
  // What the phone measured on every frame. score: null when there's nothing it can measure in this exercise.
  findings: z.object({ score: z.number().min(0).max(100).nullable(), notes: z.array(z.string().max(400)).max(40) }),
});
const Verdict = z.object({
  visible: z.boolean(),
  score: z.number(),
  headline: z.string(),
  good: z.array(z.string()),
  fixes: z.array(z.string()),
  safety: z.string(),
  // Faults the coach sees in a frame that the phone doesn't measure. frame: 1 for the first image.
  extra: z.array(z.object({ frame: z.number(), part: z.enum(PART_NAMES), text: z.string() })),
});
export type FormVerdict = z.infer<typeof Verdict>;
export type SavedSet = z.input<typeof SavedSet>;
// A result worked out by the phone alone, in the coach's words' shape.
const PhoneResult = SavedSet.extend({
  visible: z.boolean(), score: z.number().min(0).max(100), headline: z.string().max(80), good: z.array(z.string().max(300)).max(3),
  fixes: z.array(z.string().max(300)).max(3), safety: z.string().max(300),
  extra: z.array(z.object({ frame: z.number().int(), part: z.enum(PART_NAMES), text: z.string().max(200) })).max(2),
});

/** The AI coach's look at a set: what the phone measured on every frame, and a few still frames from the video (never
 * the video). The measurements set the score; the coach explains them and adds what only eyes catch. */
export async function checkForm(raw: z.input<typeof Input>): Promise<(FormVerdict & { id: number | null }) | { error: "limit" | "locked" | "failed" }> {
  const input = Input.safeParse(raw);
  if (!input.success) return { error: "failed" };
  const { supabase, user, access } = await appData();
  if (access.locked) return { error: "locked" };
  const { set, frames, findings } = input.data;
  const { reps, seconds } = set;
  const exercise = set.exercise.key;
  // The check is saved first and the day's checks counted after, so checks sent at once can't all slip under the limit.
  // Members can't edit or delete checks (the limit counts them), so the server's key fills in or takes back this one.
  const claimed = await supabase.from("form_checks").insert({ user_id: user.id, exercise, score: null }).select("id").single();
  if (claimed.error) return { error: "failed" };
  const id: number = claimed.data.id;
  const drop = async <T,>(out: T) => (await admin().from("form_checks").delete().eq("id", id), out);
  const done = await supabase.from("form_checks").select("id", { count: "exact", head: true }).eq("ai", true).gte("created_at", new Date(Date.now() - 86_400_000).toISOString());
  if (done.error) return drop({ error: "failed" as const });
  if ((done.count ?? 0) > DAILY_LIMIT) return drop({ error: "limit" as const });

  const e = EXERCISES[exercise as keyof typeof EXERCISES];
  const prompt = `You are an experienced strength coach. A member filmed one set of ${e.name} (it works the ${e.muscles.join(", ").toLowerCase()}) and wants to know exactly what to fix.
Their phone tracked their body in every frame of the video${reps != null ? ` and counted ${reps} reps` : ""} in about ${Math.round(seconds)} seconds. What it measured:
${findings.notes.map((n) => `- ${n}`).join("\n")}
Trust these measurements over your eyes. Everything you write must agree with them: never call something a fault when they say it's fine, and never praise something they flag.
The ${frames.length} images are still frames from the video, in time order, each cropped around the person:
${frames.map((f, i) => `${i + 1}. ${f.label}`).join("\n")}
Talk to them as "you", kindly, in plain everyday English: short sentences, no jargon, no em dashes.
- visible: ${findings.score == null ? "false only if no frame shows the moving parts of the body, or the person clearly does a different movement (squats when the set should be lateral raises). A blurry or covered frame is fine when others are clear." : "true, since the phone saw their body in every frame. false only if they clearly do a different movement (squats when the set should be lateral raises), never because a part of the body is hard to see."} Equipment never makes it false: a squat with dumbbells or no weight still counts for a barbell squat. Judge the movement, not the equipment: if the equipment differs, say so in one fix.
- score: their form out of 100. 90 or more: textbook. 75 to 89: good, with small fixes. 60 to 74: needs work. Under 60: risky or far off. 0 if not visible.
- headline: 2 to 5 words about the set that agree with the measurements, like "Hips stop short of the top" or "Strong, steady set".
- good: 1 or 2 specific things they do well, naming the body part (and the rep, if it's one rep). Nothing the measurements flag.
- fixes: 1 to 3 changes that matter most, most important first, starting with the measured faults. Each is one short sentence that says when (which reps) and what to do on the next set.
- extra: up to 2 faults you clearly see in the frames that the measurements don't cover (head position, grip, feet, a rounded back, the bar's path), each with its frame number, the body part and one short sentence on what to change. Never one the measurements already flag or say is fine. Empty if you see none.
- safety: one sentence if something they do risks an injury, otherwise an empty string.
If it's not visible, the headline says what went wrong (like "Can't see your legs" or "That looks like squats"), good and extra are empty, and the fixes say how to film it (phone at hip height, from the side, whole body in view).`;
  let v: FormVerdict;
  try {
    v = await askJson(prompt, Verdict, "form_check", { images: frames.map((f) => f.url), temperature: 0.3, maxTokens: 1500 });
  } catch (err) {
    console.error("Form check didn't answer", err);
    return drop({ error: "failed" as const }); // a failed try doesn't use up a check
  }
  const extra = v.visible ? v.extra.filter((x) => x.frame >= 1 && x.frame <= frames.length).slice(0, 2).map((x) => ({ ...x, text: x.text.slice(0, 200) })) : [];
  // The measured score, less 5 points for each fault only the coach saw; the coach's own when nothing was measured.
  const score = findings.score == null ? Math.min(100, Math.max(0, v.score)) : Math.max(10, findings.score - 5 * extra.length);
  const verdict: FormVerdict = {
    visible: v.visible,
    score: v.visible ? Math.round(score) : 0,
    headline: v.headline.slice(0, 60),
    good: v.visible ? v.good.slice(0, 2).map((s) => s.slice(0, 200)) : [],
    fixes: v.fixes.slice(0, 3).map((s) => s.slice(0, 200)),
    safety: v.safety.slice(0, 240),
    extra,
  };
  // Nothing measured wrong: the headline says so and the coach's fixes go, so its words can't contradict the phone (it
  // sometimes still calls a measured-fine top "short"). Its extra finds stay, as moments.
  if (verdict.visible && set.report.measured && !set.report.moments.length) {
    verdict.headline = reps == null ? "Held right the whole time" : "Every rep measured right";
    verdict.fixes = [];
  }
  // Its result, for Train's history. If that won't save, the check still counts (the row is there), without a result.
  const saved = await admin().from("form_checks").update({ score: verdict.visible ? verdict.score : null, result: { ...set, ...verdict } }).eq("id", id);
  if (saved.error) console.error("Form check result not saved", saved.error);
  revalidatePath("/app/train"); // the history of checks
  revalidatePath("/app/me"); // the form score on Progress
  return { ...verdict, id: saved.error ? null : id };
}

/** A result from the phone alone (the coach didn't answer, or it's a different exercise), kept for Train's history. It
 * cost no AI call, so it doesn't count toward the daily limit. Returns its id. */
export async function saveCheck(raw: z.input<typeof PhoneResult>): Promise<number | null> {
  const { supabase, user } = await currentUser();
  if (!user) return null;
  const r = PhoneResult.safeParse(raw);
  if (!r.success) return null;
  const { data, error } = await supabase.from("form_checks")
    .insert({ user_id: user.id, exercise: r.data.exercise.key, score: r.data.visible ? Math.round(r.data.score) : null, result: r.data, ai: false })
    .select("id").single();
  if (error) {
    console.error("Form check not saved", error);
    return null;
  }
  revalidatePath("/app/train");
  revalidatePath("/app/me");
  return data.id;
}

/** One-time links to upload a new check's replay (its video, then its marks) straight from the phone to private
 * storage, past Vercel's 4.5 MB request limit. Only for the user's own check, in the minutes after it. */
export async function replayUploads(id: number): Promise<[string, string] | null> {
  const { supabase, user } = await currentUser();
  if (!user || !Number.isSafeInteger(id)) return null;
  const { data: check } = await supabase.from("form_checks").select("id").eq("id", id).gte("created_at", new Date(Date.now() - 600_000).toISOString()).maybeSingle();
  if (!check) return null;
  const bucket = admin().storage.from("form-checks");
  const [video, marks] = await Promise.all([`${user.id}/${id}`, `${user.id}/${id}.json`].map((path) => bucket.createSignedUploadUrl(path)));
  return video.data && marks.data ? [video.data.signedUrl, marks.data.signedUrl] : null;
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

/** A workout of this week marked done, or not: today or an earlier day of the week (Monday = 0), never ahead. */
export async function setWorkoutDone(day: number, done: boolean) {
  const { supabase, user } = await currentUser();
  if (!user) throw new Error("Signed out");
  const input = z.object({ day: z.number().int().min(0).max(6), done: z.boolean() }).parse({ day, done });
  const { data: profile, error: missing } = await supabase.from("profiles").select("timezone").eq("id", user.id).single();
  if (missing || !profile) throw new Error("Profile not found");
  const today = localDate(profile.timezone);
  const date = addDays(today, input.day - weekday(today));
  if (date > today) throw new Error("That day hasn't come yet");
  const row = { user_id: user.id, day: date };
  const { error } = input.done ? await supabase.from("workout_logs").upsert(row) : await supabase.from("workout_logs").delete().match(row);
  if (error) throw new Error("Couldn't save");
  revalidatePath("/app/train");
}
