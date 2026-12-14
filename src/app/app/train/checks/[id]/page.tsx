import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { appData } from "@/lib/app-data";
import { admin } from "@/lib/supabase/server";
import { dayAndTime } from "@/lib/time";
import { EXERCISES } from "@/lib/workouts";
import { PastCheck } from "../../_components/past-check";

export const metadata: Metadata = { title: "Form check" };

// A past form check, opened from Train's history. Row-level security keeps it to the member's own.
export default async function PastCheckPage({ params }: PageProps<"/app/train/checks/[id]">) {
  const [{ supabase, user, profile, access, date }, { id }] = await Promise.all([appData(), params]);
  if (access.locked) redirect("/app/train");
  const { data: c } = await supabase.from("form_checks").select("id, exercise, score, result, created_at").eq("id", Number(id) || 0).maybeSingle();
  if (!c) notFound();
  // Its replay, if it uploaded: links for an hour, made only once the row above showed it's this member's.
  const { data: links } = c.result ? await admin().storage.from("form-checks").createSignedUrls([`${user.id}/${c.id}`, `${user.id}/${c.id}.json`], 3600) : { data: null };
  const replay = links?.[0]?.signedUrl && links[1]?.signedUrl ? { video: links[0].signedUrl, marks: links[1].signedUrl } : null;
  const name = (EXERCISES as Record<string, { name: string } | undefined>)[c.exercise]?.name ?? c.exercise;
  return <PastCheck id={c.id} name={name} score={c.score} saved={c.result} replay={replay} when={dayAndTime(c.created_at, profile.timezone, date)} />;
}
