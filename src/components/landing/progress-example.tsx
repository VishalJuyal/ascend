import { ProgressBoard } from "@/components/progress";
import { Tabs } from "@/components/tabs";
import type { Slot } from "@/lib/numbers";
import { progress, type ProgressInput } from "@/lib/progress";
import { addDays, DEFAULT_MEAL_TIMES } from "@/lib/time";
import motion from "./motion.module.css";
import { container, SectionHeading } from "./section";

// An example member on a Thursday evening, run through the app's own Progress maths. Each digit is one day's ticked
// meals from the first day on; lunch and snack are the ones skipped first.
const ORDER: Slot[] = ["breakfast", "dinner", "lunch", "snack"];
const member = (since: string, ticks: string, rest: Partial<ProgressInput> = {}) =>
  progress({
    today: "2026-06-11", minutes: 21 * 60, since, startMinutes: 0, mealTimes: DEFAULT_MEAL_TIMES,
    meals: Object.fromEntries([...ticks].map((n, d) => [addDays(since, d), ORDER.slice(0, Number(n))])),
    workouts: [], week: [true, false, true, false, true, false, false], weights: [], checks: [], goal: "lose", planKg: 78,
    ...rest,
  });
const WEEK_1 = member("2026-06-08", "2102", { workouts: ["2026-06-08"] });
const WEEK_4 = member("2026-05-18", "1201232" + "3323343" + "4434434" + "4344", {
  workouts: ["05-18", "05-22", "05-25", "05-27", "05-29", "06-01", "06-03", "06-05", "06-08", "06-10"].map((d) => `2026-${d}`),
  weights: [["05-18", 78.4], ["05-25", 77.6], ["06-01", 77.1], ["06-08", 76.5]].map(([d, kg]) => ({ day: `2026-${d}`, kg: Number(kg) })),
  checks: [86, 80, 74, 71].map((score) => ({ exercise: "goblet_squat", score })),
});

export function ProgressExample() {
  return (
    <section id="progress" aria-labelledby="progress-title" className="scroll-mt-16 py-20 sm:py-28">
      <div className={`${container} grid items-start gap-12 lg:grid-cols-[minmax(0,1fr)_28rem] lg:gap-16`}>
        <div className="lg:sticky lg:top-28">
          <SectionHeading id="progress-title" eyebrow="Progress" title="See what’s working. Fix what isn’t.">
            Every meal you tick, workout you finish, form score and weigh-in lands on one screen. Slow start? It shows the
            next small step, because every day is a fresh chance.
          </SectionHeading>
        </div>
        <div className={motion.seq}>
          <Tabs
            label="An example member"
            tabs={[
              { label: "Week 1", content: <ProgressBoard p={WEEK_1} links={false} /> },
              { label: "Week 4", content: <ProgressBoard p={WEEK_4} links={false} /> },
            ]}
          />
          <p className="mt-4 text-center text-sm text-ink-2">An example member. Yours fills in from your own days.</p>
        </div>
      </div>
    </section>
  );
}
