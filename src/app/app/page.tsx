import { headers } from "next/headers";
import { Paywall } from "@/components/paywall";
import { Refresh } from "@/components/refresh";
import { Reminders } from "@/components/reminders";
import { Today } from "@/components/today";
import { appData } from "@/lib/app-data";
import { trialStats } from "@/lib/progress";
import { swapMeal, toggleMeal } from "./actions";

export default async function TodayPage({ searchParams }: PageProps<"/app">) {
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
  return (
    <>
      {waiting}
      {upgraded && access.paid && (
        <p role="status" className="mb-5 rounded-2xl bg-volt px-4 py-3 text-sm font-medium">
          You&apos;re in. Your plan, reminders and squat checks are unlocked.
        </p>
      )}
      <Today plan={plan} today={today} mealTimes={profile.meal_times} eaten={eaten}
        trialLeft={access.paid ? null : access.trialDaysLeft} actions={{ toggleMeal, swapMeal }} />
      <div className="mt-5"><Reminders /></div>
    </>
  );
}
