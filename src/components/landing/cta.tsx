import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import type { CSSProperties } from "react";
import { ButtonLink } from "@/components/ui";
import motion from "./motion.module.css";
import { container, display, SectionHeading } from "./section";

// The plan from the hero, building row by row as the band scrolls up.
const PLAN = [
  ["8:00 am · Breakfast", "Veggie omelette + toast"],
  ["1:00 pm · Lunch", "Grilled chicken salad"],
  ["4:30 pm · Snack", "Greek yogurt + berries"],
  ["6:00 pm · Workout", "Push day · 55 min"],
  ["8:00 pm · Dinner", "Salmon, rice + greens"],
];

export function Cta() {
  return (
    <section aria-labelledby="cta-title" className="overflow-clip bg-ink text-paper">
      <div className={`${container} grid items-center gap-12 py-20 sm:py-24 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16`}>
        <div>
          <SectionHeading id="cta-title" eyebrow="Ready when you are" title="Your plan is one minute away." dark>
            Meals, workouts and reminders built for your body. Try the full app free for 3 days.
          </SectionHeading>
          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
            <ButtonLink href="/start" size="lg">
              Build my plan
              <ArrowRightIcon aria-hidden="true" weight="bold" className="size-4.5" />
            </ButtonLink>
            <p className="text-sm font-medium text-paper/70">No card needed</p>
          </div>
        </div>
        <div aria-hidden="true" className={`mx-auto hidden w-[270px] rounded-[44px] bg-paper/10 p-2 sm:block lg:mr-6 ${motion.seq}`}>
          <div className="rounded-[36px] bg-paper px-4 pt-6 pb-5 text-ink">
            <p className="text-[11px] text-ink-2">Your plan</p>
            <p className={`text-[22px] leading-tight ${display}`}>Today</p>
            <p className="mt-1 text-[11px] font-semibold text-ink-2 tnum">1,750 kcal · 133 g protein</p>
            <ol className="mt-3 space-y-1.5">
              {PLAN.map(([when, what], i) => (
                <li key={when} style={{ "--i": i } as CSSProperties}
                  className={`rounded-2xl px-3 py-2.5 ring-1 ring-line ${i === 3 ? "bg-ink text-paper ring-ink" : ""} ${motion.seqRise}`}>
                  <span className={`block text-[10.5px] font-medium tnum ${i === 3 ? "text-paper/60" : "text-ink-2"}`}>{when}</span>
                  <span className={`block text-[13.5px] leading-tight ${display}`}>{what}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
