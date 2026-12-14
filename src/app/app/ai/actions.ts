"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { askChat, type ChatMessage } from "@/lib/ai";
import { appData } from "@/lib/app-data";
import { memberContext, plainText, SYSTEM, type TrackDay } from "@/lib/chat";
import { addDays, localDate } from "@/lib/time";
import { weekday, weekPlan } from "@/lib/workouts";

const Text = z.string().trim().min(1).max(1000);
const DAILY_LIMIT = 30; // messages in 24 hours, so one person can't run up the AI bill

export async function ask(raw: string): Promise<{ error: string } | undefined> {
  const text = Text.safeParse(raw);
  if (!text.success) return { error: "Write a message of up to 1,000 characters." };
  // appData() checks the session (and sends people without one to sign-up) and loads the profile, plan and access.
  const { supabase, user, profile, plan, eaten, today, access } = await appData();
  if (access.locked) return { error: "Your free days are up. Ascend AI comes with Pro and Coach." };
  const date = localDate(profile.timezone);
  const [track, history, sent] = await Promise.all([
    supabase.from("track_records").select("day, meals, protein_g, kcal").gte("day", addDays(date, -14)).lt("day", date),
    supabase.from("ai_messages").select("role, content").order("id", { ascending: false }).limit(12),
    supabase.from("ai_messages").select("id", { count: "exact", head: true }).eq("role", "user").gte("created_at", new Date(Date.now() - 86_400_000).toISOString()),
  ]);
  if (track.error || history.error || sent.error) return { error: "Couldn't reach Ascend AI. Try again." };
  if ((sent.count ?? 0) >= DAILY_LIMIT) return { error: `That's ${DAILY_LIMIT} messages today. Ascend AI is back tomorrow.` };

  const context = memberContext({
    profile, plan, today, eaten: eaten[today] ?? [], track: track.data as TrackDay[], access,
    workout: weekPlan(profile.workout_days, profile.goal, profile.sex)[weekday(date)],
  });
  let reply: string;
  try {
    reply = plainText(await askChat([
      { role: "system", content: `${SYSTEM}\n\n${context}` },
      ...(history.data.reverse() as ChatMessage[]),
      { role: "user", content: text.data },
    ]));
  } catch (e) {
    console.error("Ascend AI didn't answer", e);
    return { error: "Ascend AI couldn't answer just now. Try again." };
  }
  // Saved only with its answer, so a failed try leaves nothing half-done.
  const { error } = await supabase.from("ai_messages").insert([
    { user_id: user.id, role: "user", content: text.data },
    { user_id: user.id, role: "assistant", content: reply },
  ]);
  if (error) return { error: "Couldn't save that. Try again." };
  refresh(); // reruns this page only; revalidatePath would also drop every prefetched tab
}
