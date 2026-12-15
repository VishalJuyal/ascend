import type Stripe from "stripe";
import { isPlanKey, PLANS } from "@/lib/plans";
import { stripe } from "@/lib/stripe";
import { admin } from "@/lib/supabase/server";

// Stripe -> subscriptions table. The only other writer is the sign-in callback, for gifted Coach access.
export async function POST(req: Request) {
  const s = stripe();
  let event: Stripe.Event;
  try {
    event = s.webhooks.constructEvent(await req.text(), req.headers.get("stripe-signature") ?? "", process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }

  // invoice.paid: a month paid after a free one (a promo code), so its referral payout is counted then.
  const id =
    event.type === "checkout.session.completed"
      ? (event.data.object.subscription as string | null)
      : event.type === "invoice.paid"
        ? ((event.data.object.parent?.subscription_details?.subscription as string | undefined) ?? null)
      : event.type.startsWith("customer.subscription.")
        ? (event.data.object as Stripe.Subscription).id
        : null;
  if (!id) return Response.json({ ignored: event.type });

  // Re-read the subscription so out-of-order events can't store an old state.
  const sub = await s.subscriptions.retrieve(id, { expand: ["latest_invoice"] });
  const item = sub.items.data[0];
  const plan = item?.price.lookup_key ?? sub.metadata.plan;
  const userId = sub.metadata.user_id;
  if (!userId || !plan || !isPlanKey(plan)) return Response.json({ ignored: "not an Ascend subscription" });

  const db = admin();
  const { error } = await db
    .from("subscriptions")
    .upsert({
      user_id: userId,
      stripe_customer_id: typeof sub.customer === "string" ? sub.customer : sub.customer.id,
      stripe_subscription_id: sub.id,
      plan,
      status: sub.status,
      current_period_end: item ? new Date(item.current_period_end * 1000).toISOString() : null,
      updated_at: new Date().toISOString(),
    });
  // 23503: the account was deleted (deleteAccount cancels first, and that cancel comes here after), so there's nothing to
  // store. A 500 would have Stripe retry it for days.
  if (error?.code === "23503") return Response.json({ ignored: "account deleted" });
  if (error) return new Response("DB error", { status: 500 }); // Stripe retries

  // The expert whose page they joined through earns 20% of their first paid month, once per member: of what the member
  // paid, so a 100%-off code pays nothing yet and the next month, the first one they pay for, counts.
  const invoice = sub.latest_invoice as Stripe.Invoice | null;
  if (sub.status === "active" && invoice && invoice.amount_paid > 0) {
    const list = PLANS[plan][invoice.currency === "inr" ? "inr" : "usd"] * 100;
    const share = Math.min(1, invoice.amount_paid / list);
    const { data: p } = await db.from("profiles").select("referred_by").eq("id", userId).maybeSingle();
    if (p?.referred_by) {
      const { error } = await db.from("payouts").upsert(
        { expert_id: p.referred_by, member_id: userId, tier: "referral", amount_usd: Math.round(PLANS[plan].usd * 20 * share) / 100, amount_inr: Math.round(PLANS[plan].inr * 0.2 * share) },
        { onConflict: "member_id", ignoreDuplicates: true },
      );
      if (error) return new Response("DB error", { status: 500 });
    }
  }
  return Response.json({ received: true });
}
