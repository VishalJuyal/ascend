"use client";

import { Check } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { startCheckout } from "@/app/app/upgrade/actions";
import { CountUp } from "@/components/count-up";
import { Button } from "@/components/ui";
import { PLANS, price, type PlanKey } from "@/lib/plans";

type Stats = { ticked: number; total: number; fullDays: number; proteinDays: number };
type Currency = "usd" | "inr";

const PRO_FEATURES = ["Your meal plan for every day of the month", "A gym plan with exercise videos", "New dishes every month", "A nudge before each meal and workout", "AI squat checks"];

export function Paywall({ stats, currency, trialOver }: { stats?: Stats; currency: Currency; trialOver: boolean }) {
  const steady = stats && stats.ticked >= stats.total / 2;

  return (
    <div className="stagger">
      <h1 className="text-[30px] leading-tight">
        {!trialOver ? "Pick your plan" : steady ? "You've been consistent. Keep it going." : "Your 3 free days are up."}
      </h1>
      {trialOver && stats && (
        <>
          <dl className="mt-5 grid grid-cols-3 gap-3 rounded-3xl bg-ink p-5 text-paper">
            <Stat value={<><CountUp value={stats.ticked} from={0} />/{stats.total}</>} label="meals ticked" />
            <Stat value={<CountUp value={stats.proteinDays} from={0} />} label="protein days" />
            <Stat value={<CountUp value={stats.fullDays} from={0} />} label="perfect days" />
          </dl>
          <p className="mt-4 text-ink-2">
            Strength and fitness come from showing up most days, and {steady ? "you're doing that" : "every day counts"}. Your
            plan, reminders and progress stay right where you left them.
          </p>
        </>
      )}

      <div className="mt-6 space-y-3">
        <Card highlight title="Pro" price={price("pro_monthly", currency)} note="Your AI meal plan" features={PRO_FEATURES}
          action={<Checkout plan="pro_monthly" label="Continue with Pro" primary />} />
        <Card title="Coach" price={price("coach_monthly", currency)} note="The AI plan, plus a real coach"
          features={["Everything in Pro", `${PLANS.coach_monthly.calls} video calls a month (30 min) with a verified coach, dietitian or doctor`]}
          action={<Checkout plan="coach_monthly" label="Get Coach" />} />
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

function Card(p: { title: string; price: string; note: string; features: string[]; action: ReactNode; highlight?: boolean }) {
  return (
    <section className={`rounded-3xl p-5 ${p.highlight ? "bg-mist ring-2 ring-ink" : "border border-line"}`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xl">{p.title}</h2>
        <p className="tnum"><span className="text-2xl font-extrabold">{p.price}</span><span className="text-ink-2">/month</span></p>
      </div>
      <p className="mt-1 text-sm text-ink-2">{p.note}</p>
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
