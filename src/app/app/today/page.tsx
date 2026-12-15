import { CameraIcon as Camera, CaretRightIcon as CaretRight, ShoppingCartIcon as ShoppingCart } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { Paywall } from "@/components/paywall";
import { Reminders } from "@/components/reminders";
import { Today } from "@/components/today";
import { appData } from "@/lib/app-data";
import { SLOTS } from "@/lib/numbers";
import { trialStats } from "@/lib/progress";
import { admin } from "@/lib/supabase/server";
import { localMinutes } from "@/lib/time";
import { weekPlan } from "@/lib/workouts";
import { paywallProps } from "../upgrade/paywall-props";
import { NewMonth } from "./_components/new-month";
import { Confirming } from "./_components/confirming";
import { removeFood, swapMeal, toggleMeal } from "./actions";

export default async function TodayPage({ searchParams }: PageProps<"/app/today">) {
  const { user, profile, plan, eaten, foods, today, access, isExpert } = await appData();
  const upgraded = (await searchParams).upgraded === "1";

  const waiting = upgraded && !access.paid && <Confirming />;
  if (access.locked) {
    return (
      <>
        {waiting}
        <Paywall {...await paywallProps(user)} trialOver stats={trialStats(plan, eaten, foods)} />
      </>
    );
  }
  if (today >= 30) return <NewMonth dishes={SLOTS.flatMap((s) => plan.library[s].map((m) => m.name))} />;
  // Small photos of this month's photo meals, from private storage; a meal whose photo didn't upload shows an icon.
  const paths = foods.map((f) => `${user.id}/${f.id}.jpg`);
  const { data: signed } = paths.length ? await admin().storage.from("meal-photos").createSignedUrls(paths, 3600) : { data: [] };
  const photos = Object.fromEntries((signed ?? []).flatMap((s) => (s.path && s.signedUrl ? [[Number(s.path.split("/")[1].slice(0, -4)), s.signedUrl]] : [])));
  return (
    <>
      {waiting}
      {upgraded && access.paid && (
        <p role="status" className="mb-5 rounded-2xl bg-volt px-4 py-3 text-sm font-medium">
          You&apos;re in. Your plan, reminders and squat checks are unlocked.
        </p>
      )}
      {!access.paid && access.trialDaysLeft === 1 && (
        <Link href="/app/upgrade" className="mb-5 block rounded-3xl bg-ink p-4 text-paper">
          <span className="block font-semibold">Last free day</span>
          <span className="mt-0.5 block text-sm text-paper/70">Tomorrow your plan, recipes and reminders lock. Pick a plan to keep them going.</span>
          <span className="mt-3 inline-flex rounded-full bg-volt px-4 py-2 text-sm font-semibold text-ink">Keep my plan</span>
        </Link>
      )}
      <Today plan={plan} today={today} mealTimes={profile.meal_times} eaten={eaten} foods={foods} photos={photos} name={profile.name ?? undefined} now={localMinutes(profile.timezone)}
        workouts={weekPlan(profile.workout_days, profile.goal, profile.sex, profile.workout_place)} workoutTime={profile.workout_time}
        trialLeft={access.paid ? null : access.trialDaysLeft} expertApp={isExpert} actions={{ toggleMeal, swapMeal, removeFood }} />
      <div className="mt-5"><Reminders /></div>
      <Link href="/app/today/groceries" className="mt-5 flex items-center gap-3 rounded-3xl border border-line px-4 py-3.5 transition active:bg-mist">
        <ShoppingCart size={24} aria-hidden="true" className="shrink-0" />
        <span className="flex-1">
          <span className="block font-semibold">Grocery list</span>
          <span className="block text-sm text-ink-2">Everything for your next 7 days of meals</span>
        </span>
        <CaretRight aria-hidden="true" weight="bold" className="size-4 shrink-0 text-ink-3" />
      </Link>
      <Link href="/app/ai" className="mt-3 flex items-center gap-3 rounded-3xl border border-line px-4 py-3.5 transition active:bg-mist">
        <Camera size={24} aria-hidden="true" className="shrink-0" />
        <span className="flex-1">
          <span className="block font-semibold">Eating out?</span>
          <span className="block text-sm text-ink-2">Snap the menu and Ascend AI picks what to order</span>
        </span>
        <CaretRight aria-hidden="true" weight="bold" className="size-4 shrink-0 text-ink-3" />
      </Link>
    </>
  );
}
