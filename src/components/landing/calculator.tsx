"use client";

import { ArrowRight } from "@phosphor-icons/react";
import { useState } from "react";
import { CountUp } from "@/components/count-up";
import { Segmented } from "@/components/segmented";
import { ButtonLink } from "@/components/ui";
import { type Goal, type Sex, targets } from "@/lib/numbers";
import motion from "./motion.module.css";
import { container, display, SectionHeading } from "./section";

const GOALS = [
  { id: "lose", label: "Lose fat" },
  { id: "lean", label: "Get lean" },
  { id: "gain", label: "Build muscle" },
] as const;
const SEXES = [
  { id: "female", label: "Woman" },
  { id: "male", label: "Man" },
] as const;
// A typical 30-year-old who is on their feet a fair bit. The app uses your own age, height and day.
const HEIGHT: Record<Sex, number> = { female: 163, male: 176 };

export function Calculator() {
  const [goal, setGoal] = useState<Goal>("lose");
  const [sex, setSex] = useState<Sex>("female");
  const [kg, setKg] = useState(70);
  // From a healthy weight up, so a calorie cut is always allowed (the app plans muscle gain below it).
  const min = Math.ceil(18.5 * (HEIGHT[sex] / 100) ** 2);
  const weightKg = Math.max(kg, min);
  const t = targets({ sex, age: 30, heightCm: HEIGHT[sex], weightKg, activity: "moderate" }, goal);
  const macros = [
    { label: "Protein", g: t.protein, kcal: t.protein * 4, color: "bg-ink" },
    { label: "Carbs", g: t.carbs, kcal: t.carbs * 4, color: "bg-volt" },
    { label: "Fat", g: t.fat, kcal: t.fat * 9, color: "bg-ink-3" },
  ];
  const total = macros.reduce((sum, m) => sum + m.kcal, 0);
  return (
    <section aria-labelledby="calc-title" className="py-20 sm:py-28">
      <div className={`${container} grid items-center gap-12 lg:grid-cols-2 lg:gap-16`}>
        <SectionHeading id="calc-title" eyebrow="Try it" title="Your numbers, live.">
          Pick a goal and slide to your weight. It’s the same maths the app uses for your plan, so you can see what a day
          should add up to before you sign up.
        </SectionHeading>
        <div className={`rounded-3xl bg-paper p-5 shadow-[0_30px_60px_-36px_rgba(20,22,26,0.35)] ring-1 ring-line sm:p-7 ${motion.reveal}`}>
          <div className="space-y-4">
            <Segmented legend="Goal" name="calc-goal" value={goal} options={GOALS} onChange={setGoal} />
            <Segmented legend="You are a" name="calc-sex" value={sex} options={SEXES} onChange={setSex} />
            <label className="block">
              <span className="flex justify-between text-sm font-medium text-ink-2">
                Weight
                <span className="font-semibold text-ink tnum">
                  {weightKg} kg · {Math.round(weightKg * 2.20462)} lb
                </span>
              </span>
              <input type="range" min={min} max={130} value={weightKg} onChange={(e) => setKg(Number(e.target.value))}
                className="mt-3 w-full cursor-pointer accent-ink" />
            </label>
          </div>
          <dl className="mt-6 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-ink p-4 text-paper">
              <dt className="text-xs font-medium text-paper/70">Calories a day</dt>
              <dd className={`mt-1 text-3xl tnum ${display}`}><CountUp value={t.kcal} /></dd>
            </div>
            <div className="rounded-2xl bg-mist p-4">
              <dt className="text-xs font-medium text-ink-2">Protein a day</dt>
              <dd className={`mt-1 text-3xl tnum ${display}`}><CountUp value={t.protein} /> g</dd>
            </div>
          </dl>
          <p aria-live="polite" className="sr-only">{`${t.kcal} kcal and ${t.protein} g protein a day.`}</p>
          <div aria-hidden="true" className="mt-4 flex h-2.5 gap-0.5 overflow-hidden rounded-full">
            {macros.map((m) => (
              <span key={m.label} className={`${m.color} transition-[width] duration-300`} style={{ width: `${(m.kcal / total) * 100}%` }} />
            ))}
          </div>
          <p className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-2 tnum">
            {macros.map((m) => (
              <span key={m.label} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className={`size-2 rounded-full ${m.color}`} />
                {m.label} {m.g} g
              </span>
            ))}
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-3">
            <ButtonLink href="/start">
              See my full plan
              <ArrowRight aria-hidden="true" weight="bold" className="size-4" />
            </ButtonLink>
            <p className="max-w-56 text-xs text-ink-2">
              For a 30-year-old, {HEIGHT[sex]} cm, on their feet a fair bit. Your plan uses your own details.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
