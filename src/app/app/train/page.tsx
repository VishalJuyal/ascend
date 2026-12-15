import { CaretRightIcon as CaretRight } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui";
import { appData } from "@/lib/app-data";
import { addDays, dayAndTime, daysBetween, localDate } from "@/lib/time";
import { EXERCISES, musclesOf, weekday, weekPlan } from "@/lib/workouts";
import { Week } from "./_components/week";

export const metadata: Metadata = { title: "Train" };

export default async function TrainPage({ searchParams }: PageProps<"/app/train">) {
  const { supabase, profile, access, date } = await appData();
  if (access.locked) {
    return (
      <div className="stagger">
        <h1 className="text-[30px] leading-tight">Your free days are up</h1>
        <p className="mt-2 text-ink-2">Workouts and squat checks, like your meal plan and reminders, come with Pro and Coach.</p>
        <ButtonLink href="/app/upgrade" size="lg" className="mt-6 w-full">See plans</ButtonLink>
      </div>
    );
  }

  const today = weekday(date);
  const monday = addDays(date, -today);
  const [params, { data: logs }, { data: checks }] = await Promise.all([
    searchParams,
    supabase.from("workout_logs").select("day").gte("day", monday).lte("day", date),
    supabase.from("form_checks").select("id, exercise, score, created_at, headline:result->>headline").not("result", "is", null).order("created_at", { ascending: false }).limit(10), // not one the coach is still looking at
  ]);
  const asked = Number(params.day);
  const week = weekPlan(profile.workout_days, profile.goal, profile.sex, profile.workout_place);
  // A full gym session is about an hour: too much on someone's first day back, so their first week starts lighter.
  const firstWeek = daysBetween(localDate(profile.timezone, new Date(profile.trial_started_at)), date) < 7;

  return (
    <div className="stagger">
      {firstWeek && (
        <p className="mb-5 rounded-2xl bg-volt/25 px-4 py-3 text-sm">
          <strong>Your first week: start easy.</strong> Do 2 sets of each exercise instead of 3 or 4, with a weight you could lift a few
          more times. That&apos;s about two thirds of the time shown. Next week, do them all.
        </p>
      )}
      <Week week={week} today={today} first={Number.isInteger(asked) && asked >= 0 && asked < 7 ? asked : today}
        muscles={musclesOf(week)} days={profile.workout_days} place={profile.workout_place}
        done={(logs ?? []).map((l) => daysBetween(monday, l.day))} />
      {checks?.length ? <History checks={checks} tz={profile.timezone} today={date} /> : null}
    </div>
  );
}

type Check = { id: number; exercise: string; score: number | null; created_at: string; headline: string | null };
const exerciseName = (key: string) => (EXERCISES as Record<string, { name: string } | undefined>)[key]?.name ?? key;

// The member's form checks, newest first. Each opens its result again; the replay only on the phone that filmed it.
function History({ checks, tz, today }: { checks: Check[]; tz: string; today: string }) {
  return (
    <section aria-labelledby="history-title" className="mt-8">
      <h2 id="history-title" className="text-lg">History</h2>
      <p className="mt-1 text-sm text-ink-2">Your form checks. Tap one to see it again.</p>
      <ol className="mt-3 divide-y divide-line rounded-3xl border border-line">
        {checks.map((c) => (
          <li key={c.id}>
            <Link href={`/app/train/checks/${c.id}`} className="flex items-center gap-3 px-4 py-3 transition active:bg-mist">
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{exerciseName(c.exercise)}</p>
                {c.headline && <p className="truncate text-sm">{c.headline}</p>}
                <p className="text-sm text-ink-2 tnum">{dayAndTime(c.created_at, tz, today)}</p>
              </div>
              {c.score == null ? (
                <span className="text-sm text-ink-2">No score</span>
              ) : (
                <span className={`grid size-11 shrink-0 place-items-center rounded-full text-sm font-bold tnum ${c.score >= 75 ? "bg-volt" : "bg-mist"}`}>
                  {c.score}<span className="sr-only"> out of 100</span>
                </span>
              )}
              <CaretRight aria-hidden="true" weight="bold" className="size-4 shrink-0 text-ink-3" />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}
