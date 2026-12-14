"use client";

import { Check, GoogleLogo } from "@phosphor-icons/react";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { continueWithGoogle } from "@/app/auth/actions";
import { startCheckout } from "@/app/app/upgrade/actions";
import { CountUp } from "@/components/count-up";
import { OpenInBrowser } from "@/components/open-in-browser";
import { Button } from "@/components/ui";
import { PLANS, price, type PlanKey } from "@/lib/plans";

type Stats = { ticked: number; total: number; fullDays: number; proteinDays: number };
type Currency = "usd" | "inr";

const PRO_FEATURES = ["Your meal plan for every day of the month", "A gym or home workout plan with videos", "New dishes every month", "A nudge before each meal and workout", "AI squat checks"];

// guest: not saved to an account yet, so they save it with Google before paying. demo: Stripe is in test mode.
type Guest = { inApp: boolean; authError?: string };

export function Paywall({ stats, currency, trialOver, guest, demo }: { stats?: Stats; currency: Currency; trialOver: boolean; guest?: Guest; demo?: boolean }) {
  const steady = stats && stats.ticked >= stats.total / 2;

  return (
    <div className="stagger">
      <h1 className="text-[30px] leading-tight">
        {!trialOver ? "Pick your plan" : steady ? "You've been consistent. Keep it going." : "Your free days are up."}
      </h1>
      {trialOver && stats && (
        <>
          {/* Numbers only when they flatter: "1/12 · 0 · 0" in big type would shame people at the moment we ask them to pay. */}
          {steady && (
            <dl className="mt-5 grid grid-cols-3 gap-3 rounded-3xl bg-ink p-5 text-paper">
              <Stat value={<><CountUp value={stats.ticked} from={0} />/{stats.total}</>} label="meals ticked" />
              <Stat value={<CountUp value={stats.proteinDays} from={0} />} label="protein days" />
              <Stat value={<CountUp value={stats.fullDays} from={0} />} label="perfect days" />
            </dl>
          )}
          <p className="mt-4 text-ink-2">
            Strength and fitness come from showing up most days, and {steady ? "you're doing that" : "every day counts"}. Your
            plan, reminders and progress stay right where you left them.
          </p>
        </>
      )}

      {guest && <SaveFirst {...guest} />}

      <div className="mt-6 space-y-3">
        <Card highlight title="Pro" price={price("pro_monthly", currency)} note="Your AI meal plan" features={PRO_FEATURES}
          action={!guest && <Checkout plan="pro_monthly" label="Continue with Pro" primary />} />
        <Card title="Coach" price={price("coach_monthly", currency)} note="The AI plan, plus a real coach"
          features={["Everything in Pro", `${PLANS.coach_monthly.calls} video calls a month (30 min) with a verified coach, dietitian or doctor`]}
          action={!guest && <Checkout plan="coach_monthly" label="Get Coach" />} />
      </div>

      <p className="mt-5 text-xs leading-relaxed text-ink-3">
        Cancel anytime in two taps. Full refund within 7 days (14 in the EU and UK). Unused calls end with the month; calls
        with Top-rated experts and doctors count as two.
      </p>
      {demo && (
        <p className="mt-3 rounded-2xl border border-line px-4 py-3 text-xs leading-relaxed text-ink-2">
          <strong className="text-ink">Demo store:</strong> no real money moves, so Stripe shows &quot;Sandbox&quot;. Pay with
          card 4242 4242 4242 4242, any future date and any CVC.
        </p>
      )}
    </div>
  );
}

// Before paying, a guest saves the account with Google, so the plan and what they paid for stay theirs on any phone.
function SaveFirst({ inApp, authError }: Guest) {
  return (
    <section className="mt-6 rounded-3xl bg-ink p-5 text-paper">
      <h2 className="text-lg">First, save your account</h2>
      <p className="mt-1 text-sm text-paper/70">So your plan and what you pay for stay yours, even on a new phone. One tap with Google.</p>
      {authError === "exists" ? (
        <div className="mt-4 text-sm">
          <p>That Google account already has an Ascend plan. Switch to it? The guest plan on this phone stays behind.</p>
          <form action={continueWithGoogle.bind(null, "/app/upgrade", true)} className="mt-3">
            <Button type="submit" variant="volt" className="w-full">Switch to that account</Button>
          </form>
        </div>
      ) : inApp ? (
        <OpenInBrowser then="save it with Google there" className="mt-4" />
      ) : (
        <>
          {authError && <p role="alert" className="mt-3 text-sm text-volt">Google sign-in didn&apos;t finish. Please try again.</p>}
          <form action={continueWithGoogle.bind(null, "/app/upgrade", false)} className="mt-4">
            <Submit primary><GoogleLogo size={20} weight="bold" /> Save with Google</Submit>
          </form>
        </>
      )}
    </section>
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

function Card(p: { title: string; price: string; note: string; features: string[]; action?: ReactNode; highlight?: boolean }) {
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
      {p.action && <div className="mt-5">{p.action}</div>}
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
      {pending ? "Opening…" : children}
    </Button>
  );
}
