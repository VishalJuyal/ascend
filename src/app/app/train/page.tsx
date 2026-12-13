import { PersonSimpleTaiChi } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { ExerciseRow } from "@/components/exercise-row";
import { ButtonLink } from "@/components/ui";
import { appData } from "@/lib/app-data";
import { localDate } from "@/lib/time";
import { musclesOf, weekday, weekPlan } from "@/lib/workouts";

export const metadata: Metadata = { title: "Train" };

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default async function TrainPage({ searchParams }: PageProps<"/app/train">) {
  const { profile, access } = await appData();
  if (access.locked) {
    return (
      <>
        <h1 className="text-[30px] leading-tight">Your 3 free days are up</h1>
        <p className="mt-2 text-ink-2">Workouts and squat checks, like your meal plan and reminders, come with Pro and Coach.</p>
        <ButtonLink href="/app/upgrade" size="lg" className="mt-6 w-full">See plans</ButtonLink>
      </>
    );
  }

  const today = weekday(localDate(profile.timezone));
  const asked = Number((await searchParams).day);
  const day = Number.isInteger(asked) && asked >= 0 && asked < 7 ? asked : today;
  const week = weekPlan(profile.workout_days, profile.goal);
  const workout = week[day];

  return (
    <>
      <header>
        <p className="text-sm text-ink-3">
          {profile.workout_days} gym days a week · <Link href="/app/me" className="underline">change</Link>
        </p>
        <h1 className="mt-1 text-[30px] leading-tight">{day === today ? "Today's workout" : `${DAYS[day]}'s workout`}</h1>
      </header>

      <nav aria-label="This week" className="mt-5 grid grid-cols-7 gap-1.5">
        {week.map((w, i) => (
          <Link key={i} href={`/app/train?day=${i}`} aria-current={i === day ? "page" : undefined}
            className={`flex flex-col items-center rounded-2xl py-2 transition active:scale-95 ${i === day ? "bg-ink text-paper" : "bg-mist text-ink-2 hover:bg-line"}`}>
            <span className="text-[11px] uppercase tracking-wide opacity-70">{DAYS[i].slice(0, 2)}</span>
            <span className="mt-0.5 text-[11px] font-semibold">{w ? w.short : "Rest"}</span>
            <span className={`mt-1 size-1.5 rounded-full ${i === today ? "bg-current" : "bg-transparent"}`} />
          </Link>
        ))}
      </nav>

      <div className="mt-4">
        <p className="text-sm text-ink-3">This week trains</p>
        <ul className="mt-1.5 flex flex-wrap gap-1.5">
          {musclesOf(week).map((m) => <li key={m} className="rounded-full bg-mist px-2.5 py-1 text-xs font-medium text-ink-2">{m}</li>)}
        </ul>
      </div>

      {workout ? (
        <section className="mt-6" aria-label={workout.title}>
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
        <section className="mt-6 rounded-3xl border border-line p-5">
          <h2 className="text-xl">Rest day</h2>
          <p className="mt-1 text-ink-2">Muscles grow while you rest. A walk, some stretching and a good night&apos;s sleep are enough today.</p>
        </section>
      )}

      <section className="mt-8 flex items-center gap-4 rounded-3xl bg-mist p-5">
        <PersonSimpleTaiChi size={32} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg">30-second squat check</h2>
          <p className="mt-0.5 text-sm text-ink-2">Film a set or upload a video. Get reps, a form score and what to fix.</p>
        </div>
        <ButtonLink href="/app/train/squat" variant="ink">Start</ButtonLink>
      </section>
    </>
  );
}
