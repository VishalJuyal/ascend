import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { appData } from "@/lib/app-data";

export const metadata: Metadata = { title: "Form check" }; // the squat check, and the AI coach's check of any exercise

export default async function WorkoutCheckPage() {
  const { access } = await appData();
  if (access.locked) redirect("/app/train");
  return null; // the check itself is in the app shell (SquatHost), so an upload keeps going on the other tabs
}
