"use client";

import Link from "next/link";
import { useState } from "react";
import type { Workout } from "@/lib/workouts";
import { ExerciseRow } from "./exercise-row";
import { FormCheck } from "./form-check";

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// Days switch in the browser: the whole week is already here, so no request (or prefetch) per day.
export function Week({ week, today, first, muscles, gymDays }: { week: (Workout | null)[]; today: number; first: number; muscles: string[]; gymDays: number }) {
  const [day, setDay] = useState(first);
  const workout = week[day];
  return (
    <>
      <header>
        <p className="text-sm text-ink-3">
          {gymDays} gym days a week · <Link href="/app/me" className="underline">change</Link>
        </p>
        <h1 className="mt-1 text-[30px] leading-tight">{day === today ? "Today's workout" : `${DAYS[day]}'s workout`}</h1>
      </header>

      <div role="group" aria-label="This week" className="mt-5 grid grid-cols-7 gap-1.5">
        {week.map((w, i) => (
          <button key={i} type="button" onClick={() => setDay(i)} aria-pressed={i === day} aria-label={`${DAYS[i]}: ${w ? w.title : "rest"}`}
            className={`flex flex-col items-center rounded-2xl py-2 transition active:scale-95 ${i === day ? "bg-ink text-paper" : "bg-mist text-ink-2 hover:bg-line"}`}>
            <span className="text-[11px] uppercase tracking-wide opacity-70">{DAYS[i].slice(0, 2)}</span>
            <span className="mt-0.5 text-[11px] font-semibold">{w ? w.short : "Rest"}</span>
            <span className={`mt-1 size-1.5 rounded-full ${i === today ? "bg-current" : "bg-transparent"}`} />
          </button>
        ))}
      </div>

      <div className="mt-4">
        <p className="text-sm text-ink-3">This week trains</p>
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {muscles.map((m) => <li key={m} className="rounded-full bg-mist px-2.5 py-1 text-xs font-medium text-ink-2">{m}</li>)}
        </ul>
      </div>

      {workout ? (
        <section key={day} className="mt-6 animate-rise" aria-label={workout.title}>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-xl">{workout.title}</h2>
            <p className="text-sm text-ink-2 tnum">about {workout.minutes} min</p>
          </div>
          <p className="mt-1 text-ink-2">{workout.focus}</p>
          <p className="mt-4 rounded-2xl bg-mist px-4 py-3 text-sm text-ink-2">
            Warm up for 5–10 minutes first. Pick a weight you could lift 2 more times at the end of each set, and add a little when that gets easy.
          </p>
          <ol className="mt-4 space-y-3">
            {workout.items.map((item) => <ExerciseRow key={item.key} item={item} />)}
          </ol>
        </section>
      ) : (
        <section key={day} className="mt-6 animate-rise rounded-3xl border border-line p-5">
          <h2 className="text-xl">Rest day</h2>
          <p className="mt-1 text-ink-2">Muscles grow while you rest. A walk, some stretching and a good night&apos;s sleep are enough today.</p>
        </section>
      )}
      <FormCheck key={`check-${day}`} workout={workout} day={day === today ? "today's" : `${DAYS[day]}'s`} />
    </>
  );
}
