import { GoogleLogo } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import { continueWithGoogle, signOut } from "@/app/auth/actions";
import { OpenInBrowser } from "@/components/open-in-browser";
import { ProgressBoard } from "@/components/progress";
import { Reminders } from "@/components/reminders";
import { Tabs } from "@/components/tabs";
import { btn, ButtonLink } from "@/components/ui";
import { appData } from "@/lib/app-data";
import { targets } from "@/lib/numbers";
import { isSalesEmail, PLANS } from "@/lib/plans";
import { progress } from "@/lib/progress";
import { bodyOf, DIET_LABEL, GOAL_LABEL, googleEmail } from "@/lib/profile";
import { isInAppBrowser } from "@/lib/site";
import { addDays, localDate, localMinutes } from "@/lib/time";
import { weekPlan } from "@/lib/workouts";
import { openPortal } from "../upgrade/actions";
import { BasicsForm } from "./_components/basics-form";
import { WeeklyReport } from "./_components/weekly-report";
import { WeightForm } from "./_components/weight-form";
import { DeleteButton } from "@/components/delete-button";

export const metadata: Metadata = { title: "Me" };

export default async function MePage({ searchParams }: PageProps<"/app/me">) {
  const { supabase, user, profile, access, sub, mealsByDate, date } = await appData();
  const [params, { data: expert }, workouts, weights, checks] = await Promise.all([
    searchParams,
    // Experts who also follow a plan switch to their expert app from here.
    supabase.from("experts").select("id").eq("user_id", user.id).maybeSingle(),
    supabase.from("workout_logs").select("day").gte("day", addDays(date, -34)),
    supabase.from("weight_logs").select("day, weight_kg").gte("day", addDays(date, -182)).order("day"),
    supabase.from("form_checks").select("exercise, score").order("created_at", { ascending: false }).limit(12),
  ]);
  for (const r of [workouts, weights, checks]) if (r.error) throw new Error(r.error.message);
  const kgs = (weights.data ?? []).map((w) => ({ day: w.day as string, kg: Number(w.weight_kg) }));
  const p = progress({
    today: date,
    minutes: localMinutes(profile.timezone),
    since: localDate(profile.timezone, new Date(profile.trial_started_at)),
    startMinutes: localMinutes(profile.timezone, new Date(profile.trial_started_at)),
    mealTimes: profile.meal_times,
    meals: mealsByDate,
    workouts: (workouts.data ?? []).map((w) => w.day as string),
    week: weekPlan(profile.workout_days, profile.goal, profile.sex, profile.workout_place).map(Boolean),
    weights: kgs,
    checks: checks.data ?? [],
    goal: profile.goal,
    planKg: Number(profile.weight_kg),
  });
  const authError = params.auth_error;
  const meta = user.user_metadata ?? {};
  const guest = user.is_anonymous;
  const t = targets(bodyOf(profile), profile.goal);
  const google = (fresh: boolean) => continueWithGoogle.bind(null, "/app/me", fresh);
  const inApp = guest && isInAppBrowser((await headers()).get("user-agent"));

  const account = (
    <div className="space-y-5">
      <section className="rounded-3xl border border-line p-5">
        <div className="flex items-center gap-3">
          {meta.avatar_url ? (
            <Image src={meta.avatar_url} alt="" width={48} height={48} className="rounded-full" />
          ) : (
            <span className="grid size-12 place-items-center rounded-full bg-volt text-lg font-bold">
              {(profile.name ?? "A").slice(0, 1).toUpperCase()}
            </span>
          )}
          <div className="min-w-0">
            <p className="font-semibold">{profile.name ?? (guest ? "Guest" : "You")}</p>
            <p className="truncate text-sm text-ink-2">{guest ? "Not saved to an account yet" : user.email}</p>
          </div>
        </div>
        {authError === "exists" ? (
          <div className="mt-4 rounded-2xl bg-mist p-4 text-sm">
            <p>That Google account already has an Ascend plan. Switch to it? The guest plan on this device will be left behind.</p>
            <form action={google(true)} className="mt-3">
              <button className="font-semibold underline">Switch to that account</button>
            </form>
          </div>
        ) : authError ? (
          <p role="alert" className="mt-4 text-sm text-alert">Google sign-in didn&apos;t finish. Please try again.</p>
        ) : null}
        {guest && (
          <>
            <p className="mt-4 text-sm text-ink-2">Save your plan so it&apos;s safe and opens on any device. Your name fills in from Google.</p>
            {inApp ? (
              <OpenInBrowser then="save it with Google there" className="mt-3" />
            ) : (
              <form action={google(false)} className="mt-3">
                <button className="inline-flex h-11 items-center gap-2 rounded-full border border-line px-5 font-semibold transition hover:border-ink active:scale-[0.97]">
                  <GoogleLogo size={18} weight="bold" /> Continue with Google
                </button>
              </form>
            )}
          </>
        )}
      </section>

      <section className="rounded-3xl bg-mist p-5">
        <h2 className="text-lg">Your plan</h2>
        <p className="mt-1 text-sm text-ink-2">
          {access.paid ? `${PLANS[access.plan!].name}, active` : access.trialActive ? `Free trial, ${access.trialDaysLeft} ${access.trialDaysLeft === 1 ? "day" : "days"} left` : "Free trial ended"}
        </p>
        <div className="mt-4">
          {access.paid ? (
            sub?.stripe_customer_id
              ? <form action={openPortal}><button className="font-semibold underline">Manage billing</button></form>
              : <p className="text-sm text-ink-2">It&apos;s a gift: nothing to pay.</p>
          ) : (
            <ButtonLink href="/app/upgrade">See plans</ButtonLink>
          )}
        </div>
      </section>

      <section className="rounded-3xl border border-line p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg">Body and food</h2>
          <ButtonLink href="/start?edit=1" variant="ghost">Edit</ButtonLink>
        </div>
        <p className="mt-2 text-[15px]">
          {GOAL_LABEL[profile.goal]} · {profile.age} · {Number(profile.height_cm)} cm · {Number(profile.weight_kg)} kg
        </p>
        <p className="text-[15px] text-ink-2">
          {DIET_LABEL[profile.diet]}{profile.allergies.length ? ` · no ${profile.allergies.join(", ").replaceAll("_", " ")}` : ""}
        </p>
        <p className="mt-3 text-sm text-ink-2 tnum">Daily target: {t.kcal.toLocaleString("en-US")} kcal · {t.protein} g protein</p>
        <p className="mt-1 text-xs text-ink-3">Changing these rebuilds your plan so every dish still fits.</p>
      </section>

      <Reminders />

      {!guest && user.email && <WeeklyReport on={profile.weekly_email} email={user.email} />}

      <section className="rounded-3xl border border-line p-5">
        <h2 className="mb-4 text-lg">Name, meals and workouts</h2>
        <BasicsForm name={profile.name ?? ""} times={profile.meal_times} workoutDays={profile.workout_days} workoutTime={profile.workout_time} />
      </section>

      <section className="rounded-3xl border border-line p-5">
        <h2 className="text-lg">Help</h2>
        <p className="mt-1 text-sm text-ink-2">A question, a bug or a refund? Write to us and a person replies by email.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href="mailto:support@glimtalk.com?subject=Ascend%20help" className={btn({ variant: "ghost" })}>Email support</a>
          <Link href="/#faq" className={btn({ variant: "ghost" })}>Questions and answers</Link>
        </div>
        <Link href="/legal" className="mt-3 inline-block text-sm text-ink-2 underline underline-offset-2">Privacy, terms and refunds</Link>
      </section>

      <section className="space-y-3 px-1">
        {expert && <Link href="/app/expert/calls" className="block text-sm font-semibold">My expert app: calls, hours and earnings</Link>}
        {isSalesEmail(googleEmail(user)) && <Link href="/app/leads" prefetch={false} className="block text-sm font-semibold">Expert leads (sales team)</Link>}
        {!guest && <form action={signOut}><button className="text-sm font-semibold">Sign out</button></form>}
        <DeleteButton />
        <p className="text-xs text-ink-3">Ascend gives general wellness guidance, not medical advice. 18+ only.</p>
      </section>
    </div>
  );

  return (
    <div className="stagger space-y-5">
      <h1 className="text-[30px] leading-tight">Me</h1>
      <Tabs label="Me" initial={params.tab === "account" || authError ? 1 : 0} tabs={[
        { label: "Progress", content: <ProgressBoard p={p} weightForm={<WeightForm last={kgs.at(-1)?.kg ?? Number(profile.weight_kg)} />} /> },
        { label: "Account", content: account },
      ]} />
    </div>
  );
}
