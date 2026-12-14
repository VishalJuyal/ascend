import { CheckIcon } from "@phosphor-icons/react/dist/ssr";
import type { CSSProperties } from "react";
import motion from "./motion.module.css";
import { RepCheck } from "./rep-check";
import { container, SectionHeading } from "./section";

// A 5-day gym week as the Train tab plans it, on a Thursday.
const WEEK: [string, string | null][] = [["Mon", "Push"], ["Tue", "Pull"], ["Wed", "Legs"], ["Thu", "Upper"], ["Fri", "Lower"], ["Sat", null], ["Sun", null]];
const TODAY = 3;

export function Workouts() {
  return (
    <section id="workouts" aria-labelledby="workouts-title" className="scroll-mt-16 overflow-clip py-20 sm:py-28">
      <div className={`${container} grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-16`}>
        <div>
          <SectionHeading id="workouts-title" eyebrow="Workouts" title="Train with a plan. Every rep checked.">
            A week of workouts for your goal, at the gym or at home, with a technique video for every exercise. Film a set and
            your phone measures each rep. Faults show in red, and a coach voice tells you what to fix.
          </SectionHeading>
          <ol
            aria-label="This week: Push, Pull and Legs done, Upper today, Lower on Friday, rest at the weekend."
            className={`mt-9 grid grid-cols-7 gap-1.5 sm:gap-2 ${motion.week} ${motion.reveal}`}
          >
            {WEEK.map(([day, workout], i) => (
              <li
                key={day}
                className={`flex flex-col items-center gap-1.5 rounded-2xl px-1 py-2.5 text-center ${i === TODAY ? "bg-ink text-paper" : "bg-mist"}`}
              >
                <span className={`text-[11px] font-semibold ${i === TODAY ? "text-paper/70" : "text-ink-2"}`}>{day}</span>
                <span className={`text-[12px] leading-tight font-semibold sm:text-[13px] ${workout ? "" : "text-ink-3"}`}>{workout ?? "Rest"}</span>
                {i < TODAY ? (
                  <span style={{ "--i": i } as CSSProperties} className={`grid size-5 place-items-center rounded-full bg-volt text-ink ${motion.weekTick}`}>
                    <CheckIcon weight="bold" className="size-3" />
                  </span>
                ) : (
                  <span className={`size-5 rounded-full border-[1.5px] ${i === TODAY ? "border-volt" : workout ? "border-line" : "border-transparent"}`} />
                )}
              </li>
            ))}
          </ol>
        </div>
        <div className={motion.reveal}>
          <RepCheck />
        </div>
      </div>
    </section>
  );
}
