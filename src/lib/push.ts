import { sendNotification, setVapidDetails } from "web-push";
import { admin } from "./supabase/server";

export type PushSub = { endpoint: string; p256dh: string; auth: string };
export type PushMessage = { title: string; body: string; url?: string; tag?: string };

let ready = false;

// Returns "gone" when the browser dropped the subscription, so the caller can delete it.
export async function sendPush(sub: PushSub, msg: PushMessage): Promise<"sent" | "gone" | "failed"> {
  if (!ready) {
    // Push services want an https: or mailto: contact; localhost is rejected.
    setVapidDetails(process.env.VAPID_SUBJECT ?? process.env.NEXT_PUBLIC_SITE_URL!, process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
    ready = true;
  }
  try {
    await sendNotification({ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } }, JSON.stringify(msg), { TTL: 3600 });
    return "sent";
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    return status === 404 || status === 410 ? "gone" : "failed";
  }
}

// Every device this person turned notifications on for; dead subscriptions are cleaned up on the way.
export async function notifyUser(userId: string, msg: PushMessage) {
  const db = admin();
  const { data: subs } = await db.from("push_subscriptions").select("endpoint, p256dh, auth").eq("user_id", userId);
  for (const s of subs ?? []) if ((await sendPush(s, msg)) === "gone") await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
}
