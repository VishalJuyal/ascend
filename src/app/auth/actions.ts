"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { notifyUser, type PushMessage } from "@/lib/push";
import { safeNext, site } from "@/lib/site";
import { stripe } from "@/lib/stripe";
import { admin, currentUser, db } from "@/lib/supabase/server";

// Guests keep their plan: Google is linked to the same account. `fresh` switches to an existing Google account instead.
export async function continueWithGoogle(next = "/app/today", fresh = false) {
  const supabase = await db();
  const { data: { user } } = await supabase.auth.getUser();
  const origin = await site();
  const to = safeNext(next, origin);
  const options = { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(to)}` };
  const { data, error } =
    user?.is_anonymous && !fresh
      ? await supabase.auth.linkIdentity({ provider: "google", options })
      : await supabase.auth.signInWithOAuth({ provider: "google", options });
  if (error || !data.url) redirect(`${to}${to.includes("?") ? "&" : "?"}auth_error=${encodeURIComponent(error?.message ?? "Google sign-in failed")}`);
  redirect(data.url);
}

export async function signOut() {
  await (await db()).auth.signOut();
  redirect("/");
}

// Cancels any live subscription first, then deletes the account; every table cascades from auth.users.
export async function deleteAccount() {
  const { supabase, user } = await currentUser();
  if (!user) redirect("/");
  const db = admin();
  const { data: sub } = await supabase.from("subscriptions").select("stripe_subscription_id, status").maybeSingle();
  if (sub?.stripe_subscription_id && sub.status !== "canceled") await stripe().subscriptions.cancel(sub.stripe_subscription_id);

  // The other side of every future call hears about it: experts lose a member's calls, members an expert's.
  const now = new Date().toISOString();
  const tell: [string, PushMessage][] = [];
  const { data: mine } = await db.from("bookings").select("id, experts(user_id)").eq("user_id", user.id).eq("status", "booked").gt("starts_at", now);
  for (const b of mine ?? []) {
    const owner = (b.experts as unknown as { user_id: string | null } | null)?.user_id;
    if (owner) tell.push([owner, { title: "A call was cancelled", body: "The member deleted their account, so that time is open again.", url: "/app/expert/calls", tag: `booking-${b.id}` }]);
  }
  // An expert's row outlives their login (bookings and payouts point at it), so hide it and free their members' calls.
  // Only the name stays, for those calls and payouts; the bio and photo go, and their short link is free for someone else.
  const { data: expert } = await db.from("experts").select("id, name, handle").eq("user_id", user.id).maybeSingle();
  if (expert) {
    await db.from("experts").update({ verified: false, handle: null, bio: "", photo_url: null }).eq("id", expert.id);
    const { data: calls } = await db.from("bookings").update({ status: "cancelled" }).eq("expert_id", expert.id).eq("status", "booked").gt("starts_at", now).select("id, user_id");
    for (const c of calls ?? []) tell.push([c.user_id, { title: "Your call was cancelled", body: `${expert.name} has left Ascend. The call is back in your monthly allowance.`, url: "/app/experts", tag: `booking-${c.id}` }]);
    revalidatePath(`/experts/${expert.id}`);
    if (expert.handle) revalidatePath(`/c/${expert.handle}`);
  }
  // Documents from an expert application, form check replays and meal photos, 1,000 at a time.
  for (const bucket of ["expert-docs", "form-checks", "meal-photos"]) {
    for (;;) {
      const { data: files } = await db.storage.from(bucket).list(user.id, { limit: 1000 });
      if (!files?.length) break;
      const { error: removing } = await db.storage.from(bucket).remove(files.map((f) => `${user.id}/${f.name}`));
      if (removing || files.length < 1000) break;
    }
  }
  after(() => Promise.all(tell.map(([id, msg]) => notifyUser(id, msg))));

  const { error } = await db.auth.admin.deleteUser(user.id);
  if (error) throw new Error("Couldn't delete the account. Please try again.");
  await supabase.auth.signOut();
  redirect("/?deleted=1");
}
