import { CheckIcon } from "@phosphor-icons/react/dist/ssr";
import { PLANS as PRICES } from "@/lib/plans";
import { ButtonLink } from "@/components/ui";
import { money, type Region } from "./money";
import motion from "./motion.module.css";
import { RegionSwitch } from "./region-switch";
import { container, display, SectionHeading } from "./section";

type Plan = {
  name: string;
  blurb: string;
  monthly?: Record<Region, number>; // no price means the free trial
  cta: string;
  features: string[];
  featured?: boolean;
};

const both = (k: keyof typeof PRICES) => ({ global: PRICES[k].usd, india: PRICES[k].inr });

const PLANS: Plan[] = [
  {
    name: "Free trial",
    blurb: "See if it fits your life.",
    cta: "Start free",
    features: ["The full app for 3 days", "Meals, workouts and reminders", "AI form check", "No card, so nothing to cancel"],
  },
  {
    name: "Pro",
    blurb: "Your AI meal plan, every day.",
    monthly: both("pro_monthly"),
    cta: "Choose Pro",
    featured: true,
    features: ["Daily meal plan with recipes", "Gym or home workouts with videos", "New dishes every month", "Reminders before meals and workouts", "AI form check on every exercise"],
  },
  {
    name: "Coach",
    blurb: "The AI plan, plus a real coach.",
    monthly: both("coach_monthly"),
    cta: "Choose Coach",
    features: ["Everything in Pro", `${PRICES.coach_monthly.calls} expert calls a month`, "Verified coaches, dietitians and doctors"],
  },
];

export function Pricing() {
  const grid = (region: Region) => (
    <ul className="mt-8 grid gap-4 md:grid-cols-3">
      {PLANS.map((plan) => (
        <PlanCard key={plan.name} plan={plan} region={region} />
      ))}
    </ul>
  );
  return (
    <section id="pricing" aria-labelledby="pricing-title" className="scroll-mt-16 py-20 sm:py-28">
      <div className={container}>
        <SectionHeading id="pricing-title" eyebrow="Pricing" title="Start free. Stay if it helps.">
          Try the full app for 3 days with no card. Then pick the plan that fits. Cancel anytime.
        </SectionHeading>
        <div className="mt-10">
          <RegionSwitch global={grid("global")} india={grid("india")} />
        </div>
        <p className="mt-6 text-sm text-ink-2">
          Expert calls are 30-minute video calls. Unused calls expire at the end of each month, and a call with a Top-rated
          expert or a doctor counts as 2.
        </p>
      </div>
    </section>
  );
}

function PlanCard({ plan, region }: { plan: Plan; region: Region }) {
  const { name, blurb, monthly, cta, features, featured } = plan;
  const muted = featured ? "text-paper/70" : "text-ink-2";
  const note = monthly ? "Billed monthly" : "No card needed";

  // Six rows on a subgrid, so prices, buttons and lists line up across cards whatever the blurb length.
  return (
    <li
      className={`row-span-6 grid grid-rows-subgrid gap-y-0 rounded-3xl p-6 sm:p-7 ${featured ? "bg-ink text-paper" : "ring-1 ring-line"} ${motion.reveal}`}
    >
      <h3 className="text-xl">{name}</h3>
      <p className={`mt-1 text-[15px] ${muted}`}>{blurb}</p>
      <p className="mt-6 flex items-baseline gap-1.5">
        <span className={`text-4xl tnum ${display}`}>{monthly ? money(region, monthly[region]) : "Free"}</span>
        <span className={`text-sm ${muted}`}>{monthly ? "/ month" : "for 3 days"}</span>
      </p>
      <p className={`mt-1 text-sm tnum ${muted}`}>{note}</p>
      <ButtonLink href="/start" variant={featured ? "volt" : "ghost"} className={`mt-6 w-full ${featured ? "focus-visible:outline-paper!" : ""}`}>
        {cta}
      </ButtonLink>
      <ul className="mt-6 space-y-3 text-[15px]">
        {features.map((f) => (
          <li key={f} className="flex gap-2.5">
            <CheckIcon aria-hidden="true" weight="bold" className={`mt-0.5 size-4.5 shrink-0 ${featured ? "text-volt" : ""}`} />
            {f}
          </li>
        ))}
      </ul>
    </li>
  );
}
