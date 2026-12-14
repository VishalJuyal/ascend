import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { appData } from "@/lib/app-data";
import { dayAndTime } from "@/lib/time";
import { EXERCISES } from "@/lib/workouts";
import { PastCheck } from "../../_components/past-check";

export const metadata: Metadata = { title: "Form check" };

// A past form check, opened from Train's history. Row-level security keeps it to the member's own.
export default async function PastCheckPage({ params }: PageProps<"/app/train/checks/[id]">) {
  const [{ supabase, profile, access, date }, { id }] = await Promise.all([appData(), params]);
  if (access.locked) redirect("/app/train");
  const { data: c } = await supabase.from("form_checks").select("id, exercise, score, result, created_at").eq("id", Number(id) || 0).maybeSingle();
  if (!c) notFound();
  const name = (EXERCISES as Record<string, { name: string } | undefined>)[c.exercise]?.name ?? c.exercise;
  return <PastCheck id={c.id} name={name} score={c.score} saved={c.result} when={dayAndTime(c.created_at, profile.timezone, date)} />;
}
