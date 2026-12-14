import { trial } from "./time";

// One source of truth for prices: the Stripe setup script, checkout, the paywall and call limits all read this.
export const PLANS = {
  pro_monthly: { name: "Pro", usd: 9.99, inr: 299, interval: "month", calls: 0 },
  coach_monthly: { name: "Coach", usd: 29.99, inr: 999, interval: "month", calls: 2 },
} as const;
export type PlanKey = keyof typeof PLANS;
export const isPlanKey = (k: string): k is PlanKey => k in PLANS;

export type Sub = { plan: string; status: string; current_period_end: string | null } | null;

const PAID = ["active", "trialing", "past_due"]; // past_due keeps access while Stripe retries the card

export function access(p: { trial_started_at: string; trial_days: number }, sub: Sub, now = new Date()) {
  const paid = !!sub && PAID.includes(sub.status) && isPlanKey(sub.plan);
  const t = trial(p.trial_started_at, now, p.trial_days);
  return {
    paid,
    plan: paid ? (sub!.plan as PlanKey) : null,
    trialActive: t.active,
    trialDaysLeft: paid || !t.active ? 0 : p.trial_days + 1 - t.day,
    locked: !paid && !t.active,
    callsPerMonth: paid ? PLANS[sub!.plan as PlanKey].calls : 0,
  };
}

const inList = (list: string | undefined, email?: string) =>
  !!email && (list ?? "").split(",").some((e) => e.trim().toLowerCase() === email.toLowerCase());
/** Gifted Coach access: FREE_ACCESS_EMAILS is a comma-separated list of Google account emails. */
export const isFreeEmail = (email?: string) => inList(process.env.FREE_ACCESS_EMAILS, email);
/** Who can open /app/leads: SALES_EMAILS is a comma-separated list of Google account emails. */
export const isSalesEmail = (email?: string) => inList(process.env.SALES_EMAILS, email);

export function price(key: PlanKey, currency: "usd" | "inr") {
  const p = PLANS[key];
  return currency === "inr" ? `₹${p.inr.toLocaleString("en-IN")}` : `$${p.usd}`;
}
