// Creates (or reuses) the Stripe test products, prices and billing portal. Safe to run again.
// Run: set -a; . ./.env.local; set +a; pnpm dlx tsx scripts/stripe-setup.mts
import Stripe from "stripe";
import { PLANS } from "../src/lib/plans";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
if (!process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_")) throw new Error("Use a test-mode key (sk_test_...)");

const products: Record<string, string> = {};
for (const [key, p] of Object.entries(PLANS)) {
  const usd = Math.round(p.usd * 100), inr = p.inr * 100;
  const name = `Ascend ${p.name}`;
  const existing = (await stripe.prices.list({ lookup_keys: [key], limit: 1, expand: ["data.currency_options", "data.product"] })).data[0];
  const same = existing?.unit_amount === usd && existing.currency_options?.inr?.unit_amount === inr && (existing.product as Stripe.Product).name === name;
  if (same) {
    console.log(`${key}: ${existing.id} (exists)`);
    continue;
  }
  products[p.name] ??=
    // search matches words, so "Ascend Coach" also finds "Ascend Coach Max"
    (await stripe.products.search({ query: `name:'${name}'` })).data.find((x) => x.name === name)?.id ??
    (await stripe.products.create({ name })).id;
  const created = await stripe.prices.create({
    product: products[p.name],
    lookup_key: key,
    transfer_lookup_key: true, // Stripe prices can't be edited, so a new amount gets a new price that takes over the key
    currency: "usd",
    unit_amount: usd,
    currency_options: { inr: { unit_amount: inr } },
    recurring: { interval: p.interval },
  });
  if (existing) await stripe.prices.update(existing.id, { active: false });
  console.log(`${key}: ${created.id} (${existing ? "replaced the old price" : "created"})`);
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
