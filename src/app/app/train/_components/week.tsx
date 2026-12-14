"use client";

import { Barbell, Check, House } from "@phosphor-icons/react";
import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { PLACES, type Place, type Workout } from "@/lib/workouts";
import { DoneMark } from "@/components/done-mark";
import { Button } from "@/components/ui";
import { setWorkoutDone, setWorkoutPlace } from "../actions";
import { ExerciseRow } from "./exercise-row";
import { FormCheck } from "./form-check";

const SQUATS = ["back_squat", "goblet_squat", "bw_squat"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// Days switch in the browser: the whole week is already here, so no request (or prefetch) per day. Gym or home is
// saved to the profile, and the page comes back with that week. done: weekdays of this week marked done.
type Props = { week: (Workout | null)[]; today: number; first: number; muscles: string[]; days: number; place: Place; done: number[] };
export function Week({ week, today, first, muscles, days, place, done }: Props) {
  const [day, setDay] = useState(first);
  // This week's squat (in women's plans its video shows a woman), for a squat video uploaded from the squat test.
  const squat = week.flatMap((w) => w?.items ?? []).find((i) => SQUATS.includes(i.key)) ?? null;
  const [doneDays, setDoneDays] = useState(done);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  async function toggleDone(d: number) {
    const on = !doneDays.includes(d);
    const before = doneDays;
    setDoneDays(on ? [...doneDays, d] : doneDays.filter((x) => x !== d));
    setSaving(true);
    setError("");
    if (on) navigator.vibrate?.(12);
    try {
      await setWorkoutDone(d, on);
    } catch {
      setDoneDays(before);
      setError("Couldn't save that. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }
  const [shown, setShown] = useOptimistic(place);
  const [switching, start] = useTransition();
  const pick = (p: Place) => p !== shown && start(async () => (setShown(p), await setWorkoutPlace(p)));
  const workout = week[day];
  return (
    <>
      <header>
        <p className="text-sm text-ink-3">
          {days} workout days a week · <Link href="/app/me?tab=account" className="underline">change</Link>
        </p>
        <h1 className="mt-1 text-[30px] leading-tight">{day === today ? "Today's workout" : `${DAYS[day]}'s workout`}</h1>
      </header>

      <div role="group" aria-label="Where you work out" className="mt-4 grid grid-cols-2 gap-1 rounded-full bg-mist p-1">
        {PLACES.map((p) => (
          <button key={p} type="button" onClick={() => pick(p)} aria-pressed={shown === p}
            className={`flex h-10 items-center justify-center gap-2 rounded-full text-sm font-semibold transition active:scale-95 ${shown === p ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"}`}>
            {p === "gym" ? <Barbell size={18} weight={shown === p ? "fill" : "regular"} /> : <House size={18} weight={shown === p ? "fill" : "regular"} />}
            {p === "gym" ? "Gym" : "Home"}
          </button>
        ))}
      </div>

      <div role="group" aria-label="This week" className={`mt-4 grid grid-cols-7 gap-1.5 transition-opacity ${switching ? "opacity-50" : ""}`}>
        {week.map((w, i) => (
          <button key={i} type="button" onClick={() => setDay(i)} aria-pressed={i === day} aria-label={`${DAYS[i]}: ${w ? w.title : "rest"}${doneDays.includes(i) ? ", done" : ""}`}
            className={`flex flex-col items-center rounded-2xl py-2 transition active:scale-95 ${i === day ? "bg-ink text-paper" : "bg-mist text-ink-2 hover:bg-line"}`}>
            <span className="text-[11px] uppercase tracking-wide opacity-70">{DAYS[i].slice(0, 2)}</span>
            <span className="mt-0.5 text-[11px] font-semibold">{w ? w.short : "Rest"}</span>
            <span className="mt-1 grid h-3 place-items-center">
              {doneDays.includes(i)
                ? <Check weight="bold" className={`size-3 ${i === day ? "text-volt" : "text-ink"}`} />
                : <span className={`size-1.5 rounded-full ${i === today ? "bg-current" : "bg-transparent"}`} />}
            </span>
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
        <section key={`${place}-${day}`} className={`mt-6 animate-rise transition-opacity ${switching ? "opacity-50" : ""}`} aria-label={workout.title}>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-xl">{workout.title}</h2>
            <p className="text-sm text-ink-2 tnum">about {workout.minutes} min</p>
          </div>
          <p className="mt-1 text-ink-2">{workout.focus}</p>
          <p className="mt-4 rounded-2xl bg-mist px-4 py-3 text-sm text-ink-2">
            {place === "home"
              ? "Warm up for 5–10 minutes first. End each set when you could do only 2 more reps, and add reps when that gets easy."
              : "Warm up for 5–10 minutes first. Pick a weight you could lift 2 more times at the end of each set, and add a little when that gets easy."}
          </p>
          <ol className="mt-4 space-y-3">
            {workout.items.map((item) => <ExerciseRow key={item.key} item={item} />)}
          </ol>
          {day <= today && (doneDays.includes(day) ? (
            <div className="mt-5 flex items-center gap-3 rounded-3xl bg-mist p-4">
              <DoneMark size={40} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">Workout done</p>
                <p className="text-sm text-ink-2">It counts in your progress on Me.</p>
              </div>
              <button type="button" onClick={() => toggleDone(day)} disabled={saving} className="text-sm font-semibold underline disabled:opacity-50">Undo</button>
            </div>
          ) : (
            <Button type="button" variant="ink" size="lg" onClick={() => toggleDone(day)} disabled={saving} className="mt-5 w-full">
              Mark {day === today ? "today's" : `${DAYS[day]}'s`} workout done
            </Button>
          ))}
          {error && <p role="alert" className="mt-2 text-sm text-alert">{error}</p>}
        </section>
      ) : (
        <section key={day} className="mt-6 animate-rise rounded-3xl border border-line p-5">
          <h2 className="text-xl">Rest day</h2>
          <p className="mt-1 text-ink-2">Muscles grow while you rest. A walk, some stretching and a good night&apos;s sleep are enough today.</p>
        </section>
      )}
      <FormCheck key={`check-${place}-${day}`} workout={workout} day={day === today ? "today's" : `${DAYS[day]}'s`} squat={squat} />
    </>
  );
}
