import type { Metadata } from "next";
import { Today } from "@/components/today";
import { ButtonLink, Logo } from "@/components/ui";
import type { MonthPlan } from "@/lib/month";
import sample from "@/lib/sample-plan.json";
import { DEFAULT_MEAL_TIMES } from "@/lib/time";

export const metadata: Metadata = { title: "A sample day", description: "See a real Ascend meal plan before you make your own." };

// Static, rebuilt hourly so "today" stays today (dates are relative to the build).
export const revalidate = 3600;

// A real AI plan for a sample person, so anyone can look around before onboarding.
export default function SamplePage() {
  const plan = { ...sample, id: "sample", starts_on: new Date().toISOString().slice(0, 10) } as unknown as MonthPlan;
  return (
    <>
      <div className="sticky top-0 z-10 border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center justify-between px-5 py-3">
          <Logo />
          <ButtonLink href="/start">Build mine</ButtonLink>
        </div>
      </div>
      <main className="mx-auto w-full max-w-md px-5 pb-16 pt-5">
        <p className="mb-6 rounded-2xl bg-mist px-4 py-3 text-sm text-ink-2">
          A sample plan for a 28-year-old who wants to lose fat, eats everything and is allergic to peanuts. Tick meals and
          swap dishes to try it.
        </p>
        <Today plan={plan} today={0} mealTimes={DEFAULT_MEAL_TIMES} eaten={{}} />
      </main>
    </>
  );
}
