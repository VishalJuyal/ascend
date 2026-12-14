import { headers } from "next/headers";
import { Paywall } from "@/components/paywall";
import { Reminders } from "@/components/reminders";
import { Today } from "@/components/today";
import { appData } from "@/lib/app-data";
import { SLOTS } from "@/lib/numbers";
import { trialStats } from "@/lib/progress";
import { weekPlan } from "@/lib/workouts";
import { NewMonth } from "./_components/new-month";
import { Refresh } from "./_components/refresh";
import { swapMeal, toggleMeal } from "./actions";

export default async function TodayPage({ searchParams }: PageProps<"/app/today">) {
  const { profile, plan, eaten, today, access } = await appData();
  const upgraded = (await searchParams).upgraded === "1";

  const waiting = upgraded && !access.paid && (
    <p role="status" className="mb-5 rounded-2xl bg-mist px-4 py-3 text-sm">
      Confirming your payment… <Refresh />
    </p>
  );
  if (access.locked) {
    const currency = (await headers()).get("x-vercel-ip-country") === "IN" ? "inr" : "usd";
    return (
      <>
        {waiting}
        <Paywall currency={currency} trialOver stats={trialStats(plan, eaten)} />
      </>
    );
  }
  if (today >= 30) return <NewMonth dishes={SLOTS.flatMap((s) => plan.library[s].map((m) => m.name))} />;
  return (
    <>
      {waiting}
      {upgraded && access.paid && (
        <p role="status" className="mb-5 rounded-2xl bg-volt px-4 py-3 text-sm font-medium">
          You&apos;re in. Your plan, reminders and squat checks are unlocked.
        </p>
      )}
      <Today plan={plan} today={today} mealTimes={profile.meal_times} eaten={eaten}
        workouts={weekPlan(profile.workout_days, profile.goal, profile.sex)} workoutTime={profile.workout_time}
        trialLeft={access.paid ? null : access.trialDaysLeft} actions={{ toggleMeal, swapMeal }} />
      <div className="mt-5"><Reminders /></div>
    </>
  );
}
