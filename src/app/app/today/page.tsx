import { CaretRightIcon as CaretRight, ShoppingCartIcon as ShoppingCart } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Paywall } from "@/components/paywall";
import { Reminders } from "@/components/reminders";
import { Today } from "@/components/today";
import { appData } from "@/lib/app-data";
import { SLOTS } from "@/lib/numbers";
import { trialStats } from "@/lib/progress";
import { weekPlan } from "@/lib/workouts";
import { paywallProps } from "../upgrade/paywall-props";
import { NewMonth } from "./_components/new-month";
import { Refresh } from "./_components/refresh";
import { swapMeal, toggleMeal } from "./actions";

export default async function TodayPage({ searchParams }: PageProps<"/app/today">) {
  const { user, profile, plan, eaten, today, access } = await appData();
  const upgraded = (await searchParams).upgraded === "1";

  const waiting = upgraded && !access.paid && (
    <p role="status" className="mb-5 rounded-2xl bg-mist px-4 py-3 text-sm">
      Confirming your payment… <Refresh />
    </p>
  );
  if (access.locked) {
    return (
      <>
        {waiting}
        <Paywall {...await paywallProps(user)} trialOver stats={trialStats(plan, eaten)} />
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
        workouts={weekPlan(profile.workout_days, profile.goal, profile.sex, profile.workout_place)} workoutTime={profile.workout_time}
        trialLeft={access.paid ? null : access.trialDaysLeft} actions={{ toggleMeal, swapMeal }} />
      <Link href="/app/today/groceries" className="mt-5 flex items-center gap-3 rounded-3xl border border-line px-4 py-3.5 transition active:bg-mist">
        <ShoppingCart size={24} aria-hidden="true" className="shrink-0" />
        <span className="flex-1">
          <span className="block font-semibold">Grocery list</span>
          <span className="block text-sm text-ink-2">Everything for your next 7 days of meals</span>
        </span>
        <CaretRight aria-hidden="true" weight="bold" className="size-4 shrink-0 text-ink-3" />
      </Link>
      <div className="mt-5"><Reminders /></div>
    </>
  );
}
