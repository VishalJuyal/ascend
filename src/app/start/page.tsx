import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Profile } from "@/lib/profile";
import { isInAppBrowser } from "@/lib/site";
import { currentUser } from "@/lib/supabase/server";
import { Onboarding, type Initial } from "./onboarding";

export const metadata: Metadata = { title: "Build your plan" };

export default async function StartPage({ searchParams }: PageProps<"/start">) {
  const params = await searchParams;
  const edit = params.edit === "1";
  // ?ref=<expert id> from an expert's or creator's page: the signup is credited to them, with 7 free days.
  const ref = z.uuid().safeParse(params.ref).data;
  const { supabase, user } = await currentUser();
  let initial: Initial | undefined;
  // Google's name fills the form; a name they already saved wins.
  let name: string | undefined = user?.user_metadata?.full_name ?? user?.user_metadata?.name;
  const [{ data: partner }, { data: p }, { count }] = await Promise.all([
    ref ? supabase.from("experts").select("name").eq("id", ref).eq("verified", true).maybeSingle() : { data: null },
    user ? supabase.from("profiles").select("*").eq("id", user.id).maybeSingle<Profile>() : { data: null },
    user ? supabase.from("month_plans").select("id", { count: "exact", head: true }) : { count: 0 },
  ]);
  if (count && !edit) redirect(partner ? `/app/experts/${ref}` : "/app/today");
  if (p) initial = { goal: p.goal, sex: p.sex, age: p.age, heightCm: Number(p.height_cm), weightKg: Number(p.weight_kg), activity: p.activity, diet: p.diet, allergies: p.allergies, workoutDays: p.workout_days, workoutPlace: p.workout_place };
  if (p?.name) name = p.name;
  // Vercel's country header; metric everywhere else (many non-US browsers say en-US).
  const h = await headers();
  const us = !initial && h.get("x-vercel-ip-country") === "US";
  const signedIn = !!user && !user.is_anonymous;
  return (
    <Onboarding defaultUnits={us ? "us" : "metric"} initial={initial} edit={edit && !!initial} name={name}
      signedIn={signedIn} email={signedIn ? user.email : undefined} photo={user?.user_metadata?.avatar_url}
      authError={!!params.auth_error} refId={edit || !partner ? undefined : ref} partner={edit ? undefined : partner?.name.split(" ")[0]} inApp={isInAppBrowser(h.get("user-agent"))} />
  );
}
