"use client";

import { Check } from "@phosphor-icons/react";
import { useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { startCheckout } from "@/app/app/upgrade/actions";
import { Button } from "@/components/ui";
import { PLANS, price, type PlanKey } from "@/lib/plans";

type Stats = { ticked: number; total: number; fullDays: number; proteinDays: number };
type Currency = "usd" | "inr";

const PRO_FEATURES = ["Your plan for every day of the month", "New dishes every month", "A nudge 1 hour before each meal", "AI squat checks"];

export function Paywall({ stats, currency, trialOver }: { stats?: Stats; currency: Currency; trialOver: boolean }) {
  const [yearly, setYearly] = useState(true);
  const pro: PlanKey = yearly ? "pro_yearly" : "pro_monthly";
  const amount = (k: PlanKey) => PLANS[k][currency];
  const save = Math.round((1 - amount("pro_yearly") / (amount("pro_monthly") * 12)) * 100);
  const perMonth = currency === "inr" ? `₹${Math.round(amount("pro_yearly") / 12)}` : `$${(amount("pro_yearly") / 12).toFixed(2)}`;
  const steady = stats && stats.ticked >= stats.total / 2;

  return (
    <div>
      <h1 className="text-[30px] leading-tight">
        {!trialOver ? "Pick your plan" : steady ? "You've been consistent. Keep it going." : "Your 3 free days are up."}
      </h1>
      {trialOver && stats && (
        <>
          <dl className="mt-5 grid grid-cols-3 gap-3 rounded-3xl bg-ink p-5 text-paper">
            <Stat value={`${stats.ticked}/${stats.total}`} label="meals ticked" />
            <Stat value={stats.proteinDays} label="protein days" />
            <Stat value={stats.fullDays} label="perfect days" />
          </dl>
          <p className="mt-4 text-ink-2">
            Strength and fitness come from showing up most days, and {steady ? "you're doing that" : "every day counts"}. Your
            plan, reminders and progress stay right where you left them.
          </p>
        </>
      )}

      <div className="mt-6 space-y-3">
        <Card highlight title="Pro" price={price(pro, currency)} per={yearly ? "year" : "month"}
          note={yearly ? `${perMonth} a month, billed yearly` : "Billed monthly"} features={PRO_FEATURES}
          toggle={
            <div className="grid grid-cols-2 gap-1 rounded-full bg-paper p-1 text-sm" role="group" aria-label="Billing period">
              {[true, false].map((y) => (
                <button key={String(y)} onClick={() => setYearly(y)} aria-pressed={yearly === y}
                  className={`h-9 rounded-full transition ${yearly === y ? "bg-ink font-semibold text-paper" : "text-ink-2"}`}>
                  {y ? `Yearly · save ${save}%` : "Monthly"}
                </button>
              ))}
            </div>
          }
          action={<Checkout plan={pro} label="Continue with Pro" primary />} />
        <Card title="Coach" price={price("coach_monthly", currency)} per="month" note="Everything in Pro, plus a human"
          features={["4 video calls a month (30 min) with a verified coach, dietitian or doctor"]}
          action={<Checkout plan="coach_monthly" label="Get Coach" />} />
        <Card title="Coach Max" price={price("max_monthly", currency)} per="month" note="Everything in Pro, plus more time"
          features={["10 video calls a month (30 min)", "Enough for a weekly check-in"]}
          action={<Checkout plan="max_monthly" label="Get Coach Max" />} />
      </div>

      <p className="mt-5 rounded-2xl bg-mist px-4 py-3 text-xs leading-relaxed text-ink-2">
        Test mode: pay with card 4242 4242 4242 4242, any future date and any CVC. Cancel anytime in two taps. Full refund
        within 7 days (14 in the EU and UK). Unused calls end with the month; calls with Top-rated experts and doctors count as two.
      </p>
    </div>
  );
}

function Stat({ value, label }: { value: ReactNode; label: string }) {
  return (
    <div>
      <dd className="text-2xl font-extrabold text-volt tnum [font-stretch:112.5%]">{value}</dd>
      <dt className="text-xs text-paper/60">{label}</dt>
    </div>
  );
}

function Card(p: { title: string; price: string; per: string; note: string; features: string[]; action: ReactNode; toggle?: ReactNode; highlight?: boolean }) {
  return (
    <section className={`rounded-3xl p-5 ${p.highlight ? "bg-mist ring-2 ring-ink" : "border border-line"}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xl">{p.title}</h2>
        <p className="tnum"><span className="text-2xl font-extrabold">{p.price}</span><span className="text-ink-2">/{p.per}</span></p>
      </div>
      <p className="mt-1 text-sm text-ink-2">{p.note}</p>
      {p.toggle && <div className="mt-4">{p.toggle}</div>}
      <ul className="mt-4 space-y-2 text-[15px]">
        {p.features.map((f) => (
          <li key={f} className="flex gap-2.5"><Check size={18} weight="bold" className="mt-0.5 shrink-0" />{f}</li>
        ))}
      </ul>
      <div className="mt-5">{p.action}</div>
    </section>
  );
}

function Checkout({ plan, label, primary }: { plan: PlanKey; label: string; primary?: boolean }) {
  return (
    <form action={startCheckout.bind(null, plan)}>
      <Submit primary={primary}>{label}</Submit>
    </form>
  );
}

function Submit({ children, primary }: { children: ReactNode; primary?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={primary ? "volt" : "ink"} size="lg" className="w-full" disabled={pending}>
      {pending ? "Opening checkout…" : children}
    </Button>
  );
}
