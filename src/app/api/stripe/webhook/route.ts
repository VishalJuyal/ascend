import type Stripe from "stripe";
import { isPlanKey } from "@/lib/plans";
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

  const id =
    event.type === "checkout.session.completed"
      ? (event.data.object.subscription as string | null)
      : event.type.startsWith("customer.subscription.")
        ? (event.data.object as Stripe.Subscription).id
        : null;
  if (!id) return Response.json({ ignored: event.type });

  // Re-read the subscription so out-of-order events can't store an old state.
  const sub = await s.subscriptions.retrieve(id);
  const item = sub.items.data[0];
  const plan = item?.price.lookup_key ?? sub.metadata.plan;
  const userId = sub.metadata.user_id;
  if (!userId || !plan || !isPlanKey(plan)) return Response.json({ ignored: "not an Ascend subscription" });

  const { error } = await admin()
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
  if (error) return new Response("DB error", { status: 500 }); // Stripe retries
  return Response.json({ received: true });
}
