import { PersonSimpleTaiChi } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui";
import { appData } from "@/lib/app-data";
import { localDate } from "@/lib/time";
import { musclesOf, weekday, weekPlan } from "@/lib/workouts";
import { Week } from "./_components/week";

export const metadata: Metadata = { title: "Train" };

export default async function TrainPage({ searchParams }: PageProps<"/app/train">) {
  const { profile, access } = await appData();
  if (access.locked) {
    return (
      <div className="stagger">
        <h1 className="text-[30px] leading-tight">Your 3 free days are up</h1>
        <p className="mt-2 text-ink-2">Workouts and squat checks, like your meal plan and reminders, come with Pro and Coach.</p>
        <ButtonLink href="/app/upgrade" size="lg" className="mt-6 w-full">See plans</ButtonLink>
      </div>
    );
  }

  const today = weekday(localDate(profile.timezone));
  const asked = Number((await searchParams).day);
  const week = weekPlan(profile.workout_days, profile.goal);

  return (
    <div className="stagger">
      <Week week={week} today={today} first={Number.isInteger(asked) && asked >= 0 && asked < 7 ? asked : today}
        muscles={musclesOf(week)} gymDays={profile.workout_days} />

      <section className="mt-8 flex items-center gap-4 rounded-3xl bg-mist p-5">
        <PersonSimpleTaiChi size={32} className="shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 className="text-lg">30-second squat check</h2>
          <p className="mt-0.5 text-sm text-ink-2">Film a set or upload a video. Get reps, a form score and what to fix.</p>
        </div>
        <ButtonLink href="/app/train/squat" variant="ink">Start</ButtonLink>
      </section>
    </div>
  );
}
