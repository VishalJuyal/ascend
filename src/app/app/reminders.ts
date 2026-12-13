"use server";

import { z } from "zod";
import { sendPush } from "@/lib/push";
import { admin, currentUser } from "@/lib/supabase/server";

const Sub = z.object({ endpoint: z.url().startsWith("https://"), keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }) });

export async function savePush(raw: unknown) {
  const sub = Sub.parse(raw);
  const { supabase, user } = await currentUser();
  if (!user) throw new Error("Signed out");
  // The endpoint is a secret only this browser holds, so it moves to whoever is signed in here now.
  await admin().from("push_subscriptions").delete().eq("endpoint", sub.endpoint);
  const { error } = await supabase
    .from("push_subscriptions")
    .insert({ endpoint: sub.endpoint, user_id: user.id, p256dh: sub.keys.p256dh, auth: sub.keys.auth });
  if (error) throw new Error("Couldn't save");
}

export async function deletePush(endpoint: string) {
  const { supabase } = await currentUser();
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
}

const TEST = {
  meals: { title: "Lunch in 1 hour", body: "This is how your reminders look. They come 1 hour before each meal.", url: "/app/today" },
  calls: { title: "New call booked", body: "This is how it looks when a member books you.", url: "/app/expert/calls" },
};

// Shows what a real reminder looks like, without waiting for a meal time or a booking.
export async function sendTestPush(kind: keyof typeof TEST = "meals") {
  const { supabase, user } = await currentUser();
  if (!user) throw new Error("Signed out");
  const { data: subs } = await supabase.from("push_subscriptions").select("endpoint, p256dh, auth");
  const results = await Promise.all(
    (subs ?? []).map((s) => sendPush(s, { ...(TEST[kind] ?? TEST.meals), tag: "test" })),
  );
  return results.includes("sent");
}
