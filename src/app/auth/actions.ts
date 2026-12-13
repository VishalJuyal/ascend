"use server";

import { redirect } from "next/navigation";
import { stripe } from "@/lib/stripe";
import { admin, currentUser, db } from "@/lib/supabase/server";

const site = () => process.env.NEXT_PUBLIC_SITE_URL!;
const safe = (next: string) => (next.startsWith("/") && !next.startsWith("//") ? next : "/app");

// Guests keep their plan: Google is linked to the same account. `fresh` switches to an existing Google account instead.
export async function continueWithGoogle(next = "/app", fresh = false) {
  const supabase = await db();
  const { data: { user } } = await supabase.auth.getUser();
  const options = { redirectTo: `${site()}/auth/callback?next=${encodeURIComponent(safe(next))}` };
  const { data, error } =
    user?.is_anonymous && !fresh
      ? await supabase.auth.linkIdentity({ provider: "google", options })
      : await supabase.auth.signInWithOAuth({ provider: "google", options });
  if (error || !data.url) redirect(`${safe(next)}?auth_error=${encodeURIComponent(error?.message ?? "Google sign-in failed")}`);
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
  const { data: sub } = await supabase.from("subscriptions").select("stripe_subscription_id, status").maybeSingle();
  if (sub?.stripe_subscription_id && sub.status !== "canceled") await stripe().subscriptions.cancel(sub.stripe_subscription_id);
  const { error } = await admin().auth.admin.deleteUser(user.id);
  if (error) throw new Error("Couldn't delete the account. Please try again.");
  await supabase.auth.signOut();
  redirect("/?deleted=1");
}
