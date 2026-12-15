"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { askJson } from "@/lib/ai";
import { appData } from "@/lib/app-data";
import { cleanScan, MEAL_LIMIT, MealScan, mealPrompt, Photo } from "@/lib/chat";
import { SERVINGS, totals, type Item } from "@/lib/food";
import type { MonthPlan } from "@/lib/month";
import type { Slot } from "@/lib/numbers";
import { admin, currentUser } from "@/lib/supabase/server";
import { addDays, localDate } from "@/lib/time";

const SlotName = z.enum(["breakfast", "lunch", "snack", "dinner"]);
const Pick = z.object({
  planId: z.uuid(),
  day: z.number().int().min(0).max(29),
  slot: SlotName,
});

async function load(raw: unknown, columns: string) {
  const { planId, day, slot } = Pick.parse(raw);
  const { supabase, user } = await currentUser();
  if (!user) throw new Error("Signed out");
  // RLS limits this to the user's own plans.
  const { data: plan, error } = await supabase.from("month_plans").select(columns).eq("id", planId).single();
  if (error || !plan) throw new Error("Plan not found");
  return { supabase, user, plan: plan as unknown as MonthPlan, day, slot, planId };
}

export async function toggleMeal(planId: string, day: number, slot: Slot, eaten: boolean) {
  const { supabase, user, plan } = await load({ planId, day, slot }, "starts_on");
  const row = { user_id: user.id, day: addDays(plan.starts_on, day), slot };
  const { error } = eaten
    ? await supabase.from("meal_logs").upsert(row)
    : await supabase.from("meal_logs").delete().match(row);
  if (error) throw new Error("Couldn't save");
  if (!eaten) await unlog(row); // a photo meal eaten in its place goes too
}

// The member picks the dish from the same slot of their own plan.
export async function swapMeal(planId: string, day: number, slot: Slot, to: number) {
  const { supabase, user, plan } = await load({ planId, day, slot }, "starts_on, library, schedule");
  if (!Number.isInteger(to) || to < 0 || to >= plan.library[slot].length) throw new Error("No such dish");
  const schedule = plan.schedule.map((d, i) => (i === day ? { ...d, [slot]: to } : d));
  const { error } = await supabase.from("month_plans").update({ schedule }).eq("id", planId);
  if (error) throw new Error("Couldn't swap");
  // A swapped-in dish hasn't been eaten yet.
  const row = { user_id: user.id, day: addDays(plan.starts_on, day), slot };
  await supabase.from("meal_logs").delete().match(row);
  await unlog(row);
}

// Takes photo meals off their day and deletes their photos. The rows stay: the daily scan limit counts them, so members
// can't delete them and the server's key does this.
async function unlog(match: { user_id: string } & Record<string, string | number>) {
  const db = admin();
  const { data, error } = await db.from("food_logs").update({ day: null, slot: null }).match(match).select("id");
  if (error) throw new Error("Couldn't save");
  if (data.length) await db.storage.from("meal-photos").remove(data.map((r) => `${match.user_id}/${r.id}.jpg`));
}

const dayAgo = () => new Date(Date.now() - 86_400_000).toISOString();

export type MealResult = { id: number; name: string; items: Item[]; note: string };

/** Meal scan: Ascend AI estimates the meal in a photo (the photo isn't kept). The scan is saved first and the day's scans
 * counted after, so scans sent at once can't all slip under the limit; a try the AI couldn't answer is taken back. */
export async function scanMeal(rawPhoto: string, rawHint?: string): Promise<MealResult | { error: string }> {
  const photo = Photo.safeParse(rawPhoto);
  const hint = z.string().trim().max(200).optional().safeParse(rawHint);
  if (!photo.success || !hint.success) return { error: "That photo didn't come through. Try another one." };
  const { supabase, user, profile, access } = await appData();
  if (access.locked) return { error: "Your free days are up. Meal scans come with Pro and Coach." };
  const claimed = await supabase.from("food_logs").insert({ user_id: user.id }).select("id").single();
  if (claimed.error) return { error: "Couldn't reach Ascend AI. Try again." };
  const id: number = claimed.data.id;
  const drop = async <T,>(out: T) => (await admin().from("food_logs").delete().eq("id", id), out);
  const scans = await supabase.from("food_logs").select("id", { count: "exact", head: true }).gte("created_at", dayAgo());
  if (scans.error) return drop({ error: "Couldn't reach Ascend AI. Try again." });
  if ((scans.count ?? 0) > MEAL_LIMIT) return drop({ error: `That's ${MEAL_LIMIT} meal scans today. They're back tomorrow.` });

  let scan: Omit<MealResult, "id">;
  try {
    // maxTokens: Groq's free Qwen allows 1,000 output tokens a minute. An answer takes 4 to 10 s; a model that's still
    // thinking at 20 s (Gemini 3.6 Flash hung for 40 s, Dec 2026) passes to the next while they wait.
    scan = cleanScan(await askJson(mealPrompt(profile.diet, hint.data), MealScan, "meal_scan", { images: [photo.data], temperature: 0, maxTokens: 900, timeoutMs: 20_000 }));
  } catch (e) {
    console.error("Ascend AI couldn't read the meal", e);
    return drop({ error: "Ascend AI couldn't read that just now. Try again." });
  }
  // A photo with no meal in it still used the AI, so it counts.
  if (!scan.items.length) return { error: "That doesn't look like a meal. Snap the food itself, from above, in good light." };
  const { error } = await admin().from("food_logs").update({ name: scan.name, items: scan.items, ...totals(scan.items) }).eq("id", id);
  if (error) return drop({ error: "Couldn't save that. Try again." });
  return { id, ...scan };
}

const Log = z.object({
  id: z.number().int().positive(),
  slot: SlotName.nullable(), // the planned meal it was eaten in place of; null for an extra
  servings: z.number().refine((n) => SERVINGS.includes(n)),
  dropped: z.array(z.number().int().min(0).max(20)).max(20), // items the AI got wrong
});

/** "Yes, I ate it": counts a scanned meal as eaten today, in place of a planned meal (which gets ticked) or as an extra.
 * Returns a one-time link to upload its small photo straight to private storage. */
export async function logFood(raw: z.input<typeof Log>): Promise<{ upload: string | null } | { error: string }> {
  const input = Log.safeParse(raw);
  if (!input.success) return { error: "Couldn't save that. Try again." };
  const { id, slot, servings, dropped } = input.data;
  const { supabase, user } = await currentUser();
  if (!user) throw new Error("Signed out");
  const [{ data: row }, { data: profile }] = await Promise.all([
    supabase.from("food_logs").select("items").eq("id", id).maybeSingle(), // RLS: their own scans only
    supabase.from("profiles").select("timezone").eq("id", user.id).maybeSingle(),
  ]);
  if (!row || !profile) return { error: "That scan is gone. Snap the meal again." };
  const kept = (row.items as Item[]).filter((_, i) => !dropped.includes(i));
  if (!kept.length) return { error: "Keep at least one item." };
  const day = localDate(profile.timezone);
  const db = admin();
  if (slot) await unlog({ user_id: user.id, day, slot }); // one meal a slot: one counted there before makes way
  const { error } = await db.from("food_logs").update({ day, slot, servings, items: kept, ...totals(kept, servings) }).eq("id", id).eq("user_id", user.id);
  if (error) return { error: "Couldn't save that. Try again." };
  if (slot) {
    const { error: tick } = await supabase.from("meal_logs").upsert({ user_id: user.id, day, slot });
    if (tick) {
      await unlog({ user_id: user.id, id });
      return { error: "Couldn't save that. Try again." };
    }
  }
  const { data: link } = await db.storage.from("meal-photos").createSignedUploadUrl(`${user.id}/${id}.jpg`, { upsert: true });
  revalidatePath("/app/today");
  return { upload: link?.signedUrl ?? null };
}

/** Today's Remove on a photo meal: it comes off its day, and a planned meal it stood in for is unticked. */
export async function removeFood(id: number) {
  if (!Number.isSafeInteger(id)) throw new Error("No such meal");
  const { supabase, user } = await currentUser();
  if (!user) throw new Error("Signed out");
  const { data: row } = await supabase.from("food_logs").select("day, slot").eq("id", id).maybeSingle();
  if (!row?.day) return;
  await unlog({ user_id: user.id, id });
  if (row.slot) {
    const { error } = await supabase.from("meal_logs").delete().match({ user_id: user.id, day: row.day, slot: row.slot });
    if (error) throw new Error("Couldn't save");
  }
  revalidatePath("/app/today");
}
