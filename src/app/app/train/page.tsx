import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui";
import { appData } from "@/lib/app-data";
import { addDays, daysBetween } from "@/lib/time";
import { musclesOf, weekday, weekPlan } from "@/lib/workouts";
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
  const [params, { data: logs }] = await Promise.all([searchParams, supabase.from("workout_logs").select("day").gte("day", monday).lte("day", date)]);
  const asked = Number(params.day);
  const week = weekPlan(profile.workout_days, profile.goal, profile.sex, profile.workout_place);

  return (
    <div className="stagger">
      <Week week={week} today={today} first={Number.isInteger(asked) && asked >= 0 && asked < 7 ? asked : today}
        muscles={musclesOf(week)} days={profile.workout_days} place={profile.workout_place}
        done={(logs ?? []).map((l) => daysBetween(monday, l.day))} />
    </div>
  );
}
