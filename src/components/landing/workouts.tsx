import { CheckIcon } from "@phosphor-icons/react/dist/ssr";
import type { CSSProperties } from "react";
import motion from "./motion.module.css";
import { RepCheck } from "./rep-check";
import { container, display, SectionHeading } from "./section";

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
          <MuscleMap />
        </div>
        <div className={motion.reveal}>
          <RepCheck />
        </div>
      </div>
    </section>
  );
}

// Each workout of the week lights up the muscles it trains (src/lib/workouts.ts), taking turns.
const GROUPS = [
  { day: "Push", focus: "Chest, shoulders and triceps" },
  { day: "Pull", focus: "Back, rear shoulders and biceps" },
  { day: "Legs", focus: "Quads, hamstrings, glutes, calves and core" },
];

function MuscleMap() {
  return (
    <div
      role="img"
      aria-label={`The muscles each workout trains. ${GROUPS.map((g) => `${g.day}: ${g.focus.toLowerCase()}.`).join(" ")}`}
      className={`mt-4 flex items-center gap-5 rounded-3xl bg-mist p-5 sm:gap-7 sm:p-6 ${motion.reveal}`}
    >
      <svg viewBox="0 0 120 220" className="h-40 w-auto shrink-0 sm:h-48">
        <g className="fill-ink/7">
          <circle cx="60" cy="16" r="10.5" />
          <rect x="55" y="25" width="10" height="9" rx="3" />
          <path d="M39 36 Q60 29 81 36 L79 70 Q77 92 74 104 L46 104 Q43 92 41 70 Z" />
          <path d="M46 102 L74 102 L77 120 L43 120 Z" />
          <ellipse cx="31" cy="60" rx="7" ry="21" transform="rotate(10 31 60)" />
          <ellipse cx="89" cy="60" rx="7" ry="21" transform="rotate(-10 89 60)" />
          <ellipse cx="26" cy="96" rx="5.5" ry="17" transform="rotate(6 26 96)" />
          <ellipse cx="94" cy="96" rx="5.5" ry="17" transform="rotate(-6 94 96)" />
          <circle cx="24" cy="117" r="5" />
          <circle cx="96" cy="117" r="5" />
          <ellipse cx="51" cy="143" rx="9.5" ry="27" />
          <ellipse cx="69" cy="143" rx="9.5" ry="27" />
          <ellipse cx="50" cy="190" rx="6.5" ry="21" />
          <ellipse cx="70" cy="190" rx="6.5" ry="21" />
          <ellipse cx="49" cy="212" rx="7" ry="3.5" />
          <ellipse cx="71" cy="212" rx="7" ry="3.5" />
        </g>
        {/* Push: shoulders, chest, triceps. Pull: biceps, forearms, lats. Legs: core, thighs, calves. */}
        {[
          <>
            <ellipse cx="37" cy="43" rx="7" ry="7.5" />
            <ellipse cx="83" cy="43" rx="7" ry="7.5" />
            <path d="M43 44 Q51 40 59 43 L59 57 Q51 60 44 55 Z" />
            <path d="M77 44 Q69 40 61 43 L61 57 Q69 60 76 55 Z" />
            <ellipse cx="27.5" cy="63" rx="2.8" ry="12" transform="rotate(10 27.5 63)" />
            <ellipse cx="92.5" cy="63" rx="2.8" ry="12" transform="rotate(-10 92.5 63)" />
          </>,
          <>
            <ellipse cx="33.5" cy="62" rx="3.8" ry="12" transform="rotate(10 33.5 62)" />
            <ellipse cx="86.5" cy="62" rx="3.8" ry="12" transform="rotate(-10 86.5 62)" />
            <ellipse cx="26" cy="94" rx="3.8" ry="13" transform="rotate(6 26 94)" />
            <ellipse cx="94" cy="94" rx="3.8" ry="13" transform="rotate(-6 94 94)" />
            <path d="M42 59 L47 61 L48 87 L44 83 Z" />
            <path d="M78 59 L73 61 L72 87 L76 83 Z" />
          </>,
          <>
            {[62, 72, 82].map((y) => (
              <g key={y}>
                <rect x="53" y={y} width="6" height="8" rx="2" />
                <rect x="61" y={y} width="6" height="8" rx="2" />
              </g>
            ))}
            <ellipse cx="51" cy="141" rx="7.5" ry="21" />
            <ellipse cx="69" cy="141" rx="7.5" ry="21" />
            <ellipse cx="50" cy="187" rx="4.5" ry="13" />
            <ellipse cx="70" cy="187" rx="4.5" ry="13" />
          </>,
        ].map((shapes, i) => (
          <g key={i} style={{ "--i": i } as CSSProperties} className={`${motion.lit} ${i ? "fill-ink/14" : "fill-volt"}`}>
            {shapes}
          </g>
        ))}
      </svg>
      <div className="grid min-w-0">
        {GROUPS.map((g, i) => (
          <p key={g.day} style={{ "--i": i } as CSSProperties} className={`[grid-area:1/1] ${motion.turn} ${i ? "invisible motion-safe:visible" : ""}`}>
            <span className="text-sm font-semibold text-ink-2">{g.day} day</span>
            <span className={`mt-1 block text-xl leading-tight text-pretty sm:text-2xl ${display}`}>{g.focus}</span>
            <span className="mt-2 block text-sm text-ink-2">6 exercises · a video for each</span>
          </p>
        ))}
      </div>
    </div>
  );
}
