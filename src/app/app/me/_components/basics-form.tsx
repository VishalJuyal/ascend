"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import type { MealTimes } from "@/lib/time";
import { WORKOUT_DAYS } from "@/lib/workouts";
import { saveBasics } from "../actions";

const SLOTS = [["breakfast", "Breakfast"], ["lunch", "Lunch"], ["snack", "Snack"], ["dinner", "Dinner"]] as const;

export function BasicsForm({ name, times, workoutDays, workoutTime }: { name: string; times: MealTimes; workoutDays: number; workoutTime: string }) {
  const [state, action, pending] = useActionState(saveBasics, { error: "", ok: false });
  return (
    <form action={action} className="space-y-4">
      <label className="block">
        <span className="text-sm font-medium text-ink-2">Name</span>
        <input name="name" defaultValue={name} maxLength={60} autoComplete="name"
          className="mt-1.5 h-12 w-full rounded-xl border border-line px-3.5 outline-none focus:border-ink" />
      </label>
      <fieldset>
        <legend className="text-sm font-medium text-ink-2">Meal times (reminders come 1 hour before)</legend>
        <div className="mt-1.5 grid grid-cols-2 gap-3">
          {SLOTS.map(([k, label]) => (
            <label key={k} className="flex h-12 items-center justify-between rounded-xl border border-line px-3.5 focus-within:border-ink">
              <span className="text-sm text-ink-2">{label}</span>
              <input type="time" name={k} defaultValue={times[k]} required className="bg-transparent text-right tnum outline-none" />
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-medium text-ink-2">Gym workouts (reminder comes 30 min before)</legend>
        <div className="mt-1.5 grid grid-cols-2 gap-3">
          <label className="flex h-12 items-center justify-between rounded-xl border border-line px-3.5 focus-within:border-ink">
            <span className="text-sm text-ink-2">Days a week</span>
            <select name="workout_days" defaultValue={workoutDays} className="bg-transparent text-right tnum outline-none">
              {WORKOUT_DAYS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </label>
          <label className="flex h-12 items-center justify-between rounded-xl border border-line px-3.5 focus-within:border-ink">
            <span className="text-sm text-ink-2">Time</span>
            <input type="time" name="workout_time" defaultValue={workoutTime} required className="bg-transparent text-right tnum outline-none" />
          </label>
        </div>
      </fieldset>
      <div className="flex items-center gap-3">
        <Button type="submit" variant="ink" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
        <p role="status" className={`text-sm ${state.error ? "text-alert" : "text-ink-2"}`}>{state.error || (state.ok && !pending ? "Saved" : "")}</p>
      </div>
    </form>
  );
}
