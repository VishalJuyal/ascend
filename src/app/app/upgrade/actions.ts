"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { access, isPlanKey, type Sub } from "@/lib/plans";
import { site } from "@/lib/site";
import { stripe } from "@/lib/stripe";
import { currentUser } from "@/lib/supabase/server";

export async function startCheckout(plan: string) {
  if (!isPlanKey(plan)) throw new Error("Unknown plan");
  const { supabase, user } = await currentUser();
  if (!user) redirect("/start");
  // A guest pays only once the account is saved with Google: otherwise a new phone or cleared cookies lose what they paid for.
  if (user.is_anonymous) redirect("/app/upgrade");
  const [{ data: sub }, { data: profile }] = await Promise.all([
    supabase.from("subscriptions").select("plan, status, current_period_end, stripe_customer_id").maybeSingle(),
    supabase.from("profiles").select("trial_started_at").single(),
  ]);
  // Already paying: plan changes happen in the billing portal, so nobody ends up with two subscriptions.
  if (profile && access(profile.trial_started_at, sub as Sub).paid) return openPortal();

  const s = stripe();
  const price = (await s.prices.list({ lookup_keys: [plan], limit: 1 })).data[0];
  if (!price) throw new Error("Price missing: run scripts/stripe-setup.mts");
  const india = (await headers()).get("x-vercel-ip-country") === "IN";
  const session = await s.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: price.id, quantity: 1 }],
    currency: india ? "inr" : "usd",
    client_reference_id: user.id,
    customer: sub?.stripe_customer_id ?? undefined,
    customer_email: sub?.stripe_customer_id ? undefined : user.email || undefined, // guests have "", which Stripe rejects
    subscription_data: { metadata: { user_id: user.id, plan } },
    allow_promotion_codes: true,
    success_url: `${await site()}/app/today?upgraded=1`,
    cancel_url: `${await site()}/app/upgrade`,
  });
  redirect(session.url!);
}

export async function openPortal() {
  const { supabase, user } = await currentUser();
  if (!user) redirect("/start");
  const { data: sub } = await supabase.from("subscriptions").select("stripe_customer_id").maybeSingle();
  if (!sub?.stripe_customer_id) redirect("/app/upgrade");
  const session = await stripe().billingPortal.sessions.create({ customer: sub.stripe_customer_id, return_url: `${await site()}/app/me` });
  redirect(session.url);
}
