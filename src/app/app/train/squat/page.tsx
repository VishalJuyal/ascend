import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { appData } from "@/lib/app-data";

export const metadata: Metadata = { title: "Squat check" };

export default async function SquatInAppPage() {
  const { access } = await appData();
  if (access.locked) redirect("/app/train");
  return null; // the check itself is in the app shell (SquatHost), so an upload keeps going on the other tabs
}
