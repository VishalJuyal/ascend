"use client";

import { Camera, UploadSimple } from "@phosphor-icons/react";
import { useState } from "react";
import { UploadButton } from "@/components/squat/intro";
import { ButtonLink } from "@/components/ui";
import { canCheck, type Workout, type WorkoutItem } from "@/lib/workouts";
import { usePickSquatVideo } from "../../_components/squat-host";

// Under the day's workout: film a set of one of its exercises for the AI coach, or test squats live right now.
// day: "today's" or "Monday's", for the workout that's on screen.
export function FormCheck({ workout, day, squat }: { workout: Workout | null; day: string; squat: WorkoutItem | null }) {
  const pick = usePickSquatVideo();
  const items = workout?.items.filter((i) => canCheck(i.key)) ?? [];
  const [chosen, setChosen] = useState(items[0]?.key);
  return (
    <section aria-labelledby="form-check" className="mt-8 rounded-3xl bg-mist p-5">
      <h2 id="form-check" className="text-lg">Are you doing it right?</h2>
      {workout && chosen ? (
        <>
          <p className="mt-1 text-sm text-ink-2">
            Film one set from {day} {workout.title} workout and upload it. We&apos;ll count your reps and tell you what to fix.
          </p>
          <fieldset className="mt-4">
            <legend className="text-sm font-semibold">Which exercise?</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {items.map((i) => (
                <label key={i.key}
                  className="cursor-pointer rounded-full bg-paper px-3.5 py-2 text-sm font-medium transition active:scale-95 has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink">
                  <input type="radio" name="form-check" value={i.key} checked={chosen === i.key} onChange={() => setChosen(i.key)} className="sr-only" />
                  {i.name}
                </label>
              ))}
            </div>
          </fieldset>
          <UploadButton variant="ink" className="mt-4 w-full" onUpload={(file) => pick(file, chosen, items.find((i) => i.key === chosen)?.video)}>
            <UploadSimple size={18} weight="bold" aria-hidden="true" /> Upload a video
          </UploadButton>
          <p className="mt-2 text-center text-xs text-ink-2">Your video is saved privately to your account, so you can watch it again from History. Only a few still frames go to your AI coach.</p>
        </>
      ) : (
        <p className="mt-1 text-sm text-ink-2">Nothing to film {day === "today's" ? "today" : "that day"}. On a training day, upload a set and we&apos;ll check your form.</p>
      )}
      <p className="mt-6 text-sm text-ink-2">
        <span className="font-semibold text-ink">Or test your squats right now.</span> It&apos;s easy: we track you live and tell you if you&apos;re doing it right.
      </p>
      <ButtonLink href={squat ? `/app/train/workout-check?squat=${squat.key}&video=${squat.video}` : "/app/train/workout-check"} variant="paper" className="mt-4 w-full">
        <Camera size={18} weight="bold" aria-hidden="true" /> Test now
      </ButtonLink>
    </section>
  );
}
