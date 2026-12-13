import { trial } from "./time";

// One source of truth for prices: the Stripe setup script, checkout, the paywall and call limits all read this.
export const PLANS = {
  pro_monthly: { name: "Pro", usd: 9.99, inr: 299, interval: "month", calls: 0 },
  pro_yearly: { name: "Pro", usd: 59.99, inr: 1999, interval: "year", calls: 0 },
  coach_monthly: { name: "Coach", usd: 59, inr: 1999, interval: "month", calls: 4 },
  max_monthly: { name: "Coach Max", usd: 139, inr: 4499, interval: "month", calls: 10 },
} as const;
export type PlanKey = keyof typeof PLANS;
export const isPlanKey = (k: string): k is PlanKey => k in PLANS;

export type Sub = { plan: string; status: string; current_period_end: string | null } | null;

const PAID = ["active", "trialing", "past_due"]; // past_due keeps access while Stripe retries the card

export function access(trialStartedAt: string, sub: Sub, now = new Date()) {
  const paid = !!sub && PAID.includes(sub.status) && isPlanKey(sub.plan);
  const t = trial(trialStartedAt, now);
  return {
    paid,
    plan: paid ? (sub!.plan as PlanKey) : null,
    trialActive: t.active,
    trialDaysLeft: paid || !t.active ? 0 : 4 - t.day,
    locked: !paid && !t.active,
    callsPerMonth: paid ? PLANS[sub!.plan as PlanKey].calls : 0,
  };
}

export function price(key: PlanKey, currency: "usd" | "inr") {
  const p = PLANS[key];
  return currency === "inr" ? `₹${p.inr.toLocaleString("en-IN")}` : `$${p.usd}`;
}
