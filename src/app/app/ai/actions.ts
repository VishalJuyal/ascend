"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { askChat, askJson, type ChatMessage } from "@/lib/ai";
import { appData } from "@/lib/app-data";
import { DAILY_LIMIT, memberContext, MENU_NOTE, MenuScan, menuPrompt, menuReply, plainText, SYSTEM, type TrackDay } from "@/lib/chat";
import { problems } from "@/lib/food-rules";
import { addDays, localDate, localMinutes } from "@/lib/time";
import { weekday, weekPlan } from "@/lib/workouts";

const Text = z.string().trim().min(1).max(1000);
// One JPEG the phone shrank (chat.tsx keeps it under 700 kB), well inside the 1 MB Server Action limit. Never stored.
const Photo = z.string().max(750_000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/);
const MENU_LIMIT = 5; // menu scans in 24 hours: each sends a photo to the AI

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

  const past = history.data.reverse() as ChatMessage[];
  // anon: the same chat without their name in the context, for AI services that may train on what they're sent.
  // shortcut: earlier replies can still hold their first name ("Hi Asha"); strip those too if that ever matters.
  const chat = (name: string | null): ChatMessage[] => [
    {
      role: "system",
      content: `${SYSTEM}\n\n${memberContext({
        profile: { ...profile, name }, plan, today, eaten: eaten[today] ?? [], track: track.data as TrackDay[], access,
        workout: weekPlan(profile.workout_days, profile.goal, profile.sex, profile.workout_place)[weekday(date)],
      })}`,
    },
    ...past,
    { role: "user", content: text.data },
  ];
  const messages = chat(profile.name);
  const anon = chat(null);
  // Code has the last word on allergies and diet, as with every planned dish: a reply that names a food they can't eat
  // is rewritten once, and if it still names one, it gets a plain warning.
  const unsafe = (s: string) => [...new Set(problems({ name: s, ingredients: [] }, profile.allergies, profile.diet).map((p) => p.split(": ")[1]))];
  let reply: string;
  try {
    reply = plainText(await askChat(messages, anon));
    let bad = unsafe(reply);
    if (bad.length) {
      const redo: ChatMessage[] = [{ role: "assistant", content: reply }, {
        role: "user",
        content: `(From the app, not the member: your reply named ${bad.join(", ")}, which they can't eat because of their allergies or diet. Answer their last message again without it, and only suggest foods that fit their food rules.)`,
      }];
      reply = plainText(await askChat([...messages, ...redo], [...anon, ...redo]));
      bad = unsafe(reply);
      if (bad.length) reply += `\n\nHeads up: ${bad.join(" and ")} ${bad.length > 1 ? "don't" : "doesn't"} fit your allergies or diet, so skip ${bad.length > 1 ? "them" : "it"}.`;
    }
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

/** Menu scan: Ascend AI reads a photo of a menu and picks what to order. It shows in the chat like a question and its
 * answer, counts towards the daily messages, so follow-ups ("and the paneer one?") know what it picked. */
export async function scanMenu(raw: string): Promise<{ error: string } | undefined> {
  const photo = Photo.safeParse(raw);
  if (!photo.success) return { error: "That photo didn't come through. Try another one." };
  const { supabase, user, profile, plan, eaten, today, access } = await appData();
  if (access.locked) return { error: "Your free days are up. Ascend AI comes with Pro and Coach." };
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const [sent, scans] = await Promise.all([
    supabase.from("ai_messages").select("id", { count: "exact", head: true }).eq("role", "user").gte("created_at", since),
    supabase.from("ai_messages").select("id", { count: "exact", head: true }).eq("role", "user").eq("content", MENU_NOTE).gte("created_at", since),
  ]);
  if (sent.error || scans.error) return { error: "Couldn't reach Ascend AI. Try again." };
  if ((sent.count ?? 0) >= DAILY_LIMIT) return { error: `That's ${DAILY_LIMIT} messages today. Ascend AI is back tomorrow.` };
  if ((scans.count ?? 0) >= MENU_LIMIT) return { error: `That's ${MENU_LIMIT} menu scans today. You can still ask about a dish by name.` };

  const { prompt, aim } = menuPrompt({ profile, plan, today, eaten: eaten[today] ?? [], minutes: localMinutes(profile.timezone) });
  let reply: string;
  try {
    // maxTokens: Groq's free Qwen allows 1,000 output tokens a minute
    reply = menuReply(await askJson(prompt, MenuScan, "menu_scan", { images: [photo.data], temperature: 0.3, maxTokens: 1000 }), profile, aim);
  } catch (e) {
    console.error("Ascend AI couldn't read the menu", e);
    return { error: "Ascend AI couldn't read that just now. Try again." };
  }
  const { error } = await supabase.from("ai_messages").insert([
    { user_id: user.id, role: "user", content: MENU_NOTE },
    { user_id: user.id, role: "assistant", content: reply },
  ]);
  if (error) return { error: "Couldn't save that. Try again." };
  refresh();
}
