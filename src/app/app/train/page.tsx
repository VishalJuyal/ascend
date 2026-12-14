import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui";
import { appData } from "@/lib/app-data";
import { addDays, daysBetween, localDate } from "@/lib/time";
import { EXERCISES, musclesOf, weekday, weekPlan } from "@/lib/workouts";
import { Week } from "./_components/week";

export const metadata: Metadata = { title: "Train" };

export default async function TrainPage({ searchParams }: PageProps<"/app/train">) {
  const { supabase, profile, access, date } = await appData();
  if (access.locked) {
    return (
      <div className="stagger">
        <h1 className="text-[30px] leading-tight">Your 3 free days are up</h1>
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
    supabase.from("form_checks").select("id, exercise, score, created_at").order("created_at", { ascending: false }).limit(10),
  ]);
  const asked = Number(params.day);
  const week = weekPlan(profile.workout_days, profile.goal, profile.sex, profile.workout_place);

  return (
    <div className="stagger">
      <Week week={week} today={today} first={Number.isInteger(asked) && asked >= 0 && asked < 7 ? asked : today}
        muscles={musclesOf(week)} days={profile.workout_days} place={profile.workout_place}
        done={(logs ?? []).map((l) => daysBetween(monday, l.day))} />
      {checks?.length ? <History checks={checks} tz={profile.timezone} today={date} /> : null}
    </div>
  );
}

type Check = { id: number; exercise: string; score: number | null; created_at: string };
const exerciseName = (key: string) => (EXERCISES as Record<string, { name: string } | undefined>)[key]?.name ?? key;

// The member's form checks, newest first. The video never leaves the phone, so a check keeps its exercise and score.
function History({ checks, tz, today }: { checks: Check[]; tz: string; today: string }) {
  const when = (iso: string) => {
    const at = new Date(iso);
    const day = localDate(tz, at);
    const name = day === today ? "Today" : day === addDays(today, -1) ? "Yesterday"
      : at.toLocaleDateString("en-US", { timeZone: tz, weekday: "short", month: "short", day: "numeric" });
    return `${name}, ${at.toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit" }).toLowerCase()}`;
  };
  return (
    <section aria-labelledby="checks-title" className="mt-8">
      <h2 id="checks-title" className="text-lg">Your form checks</h2>
      <p className="mt-1 text-sm text-ink-2">Videos stay on your phone, so each check keeps its exercise and score.</p>
      <ol className="mt-3 divide-y divide-line rounded-3xl border border-line">
        {checks.map((c) => (
          <li key={c.id} className="flex items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{exerciseName(c.exercise)}</p>
              <p className="text-sm text-ink-2 tnum">{when(c.created_at)}</p>
            </div>
            {c.score == null ? (
              <span className="text-sm text-ink-2">Couldn&apos;t see it</span>
            ) : (
              <span className={`grid size-11 shrink-0 place-items-center rounded-full text-sm font-bold tnum ${c.score >= 75 ? "bg-volt" : "bg-mist"}`}>
                {c.score}<span className="sr-only"> out of 100</span>
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
