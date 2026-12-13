import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SquatCheck } from "@/components/squat/squat-check";
import { appData } from "@/lib/app-data";

export const metadata: Metadata = { title: "Squat check" };

export default async function SquatInAppPage() {
  const { access } = await appData();
  if (access.locked) redirect("/app/train");
  return <SquatCheck inApp />;
}
