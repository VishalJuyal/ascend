"use server";

import { z } from "zod";
import { sendPush } from "@/lib/push";
import { currentUser } from "@/lib/supabase/server";

const Sub = z.object({ endpoint: z.url().startsWith("https://"), keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }) });

export async function savePush(raw: unknown) {
  const sub = Sub.parse(raw);
  const { supabase, user } = await currentUser();
  if (!user) throw new Error("Signed out");
  const { error } = await supabase
    .from("push_subscriptions")
    .upsert({ endpoint: sub.endpoint, user_id: user.id, p256dh: sub.keys.p256dh, auth: sub.keys.auth });
  if (error) throw new Error("Couldn't save");
}

export async function deletePush(endpoint: string) {
  const { supabase } = await currentUser();
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
}

// Shows what a real reminder looks like, without waiting for a meal time.
export async function sendTestPush() {
  const { supabase, user } = await currentUser();
  if (!user) throw new Error("Signed out");
  const { data: subs } = await supabase.from("push_subscriptions").select("endpoint, p256dh, auth");
  const results = await Promise.all(
    (subs ?? []).map((s) => sendPush(s, { title: "Lunch in 1 hour", body: "This is how your reminders look. They come 1 hour before each meal.", url: "/app", tag: "test" })),
  );
  return results.includes("sent");
}
