// Creates (or reuses) the Stripe test products, prices and billing portal. Safe to run again.
// Run: set -a; . ./.env.local; set +a; pnpm dlx tsx scripts/stripe-setup.mts
import Stripe from "stripe";
import { PLANS } from "../src/lib/plans";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
if (!process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_")) throw new Error("Use a test-mode key (sk_test_...)");

const products: Record<string, string> = {};
for (const [key, p] of Object.entries(PLANS)) {
  const existing = (await stripe.prices.list({ lookup_keys: [key], limit: 1 })).data[0];
  if (existing) {
    console.log(`${key}: ${existing.id} (exists)`);
    continue;
  }
  products[p.name] ??=
    (await stripe.products.search({ query: `name:'Ascend ${p.name}'` })).data[0]?.id ??
    (await stripe.products.create({ name: `Ascend ${p.name}` })).id;
  const created = await stripe.prices.create({
    product: products[p.name],
    lookup_key: key,
    currency: "usd",
    unit_amount: Math.round(p.usd * 100),
    currency_options: { inr: { unit_amount: p.inr * 100 } },
    recurring: { interval: p.interval },
  });
  console.log(`${key}: ${created.id} (created)`);
}

if (!(await stripe.billingPortal.configurations.list({ limit: 1 })).data.length) {
  await stripe.billingPortal.configurations.create({
    business_profile: { headline: "Manage your Ascend plan" },
    features: {
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: "at_period_end" },
    },
  });
  console.log("billing portal: created");
}
