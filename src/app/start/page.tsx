import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { currentUser } from "@/lib/supabase/server";
import { Onboarding } from "./onboarding";

export const metadata: Metadata = { title: "Build your plan" };

export default async function StartPage() {
  const { supabase, user } = await currentUser();
  if (user) {
    const { count } = await supabase.from("month_plans").select("id", { count: "exact", head: true });
    if (count) redirect("/app");
  }
  // Vercel's country header; metric everywhere else (many non-US browsers say en-US).
  const us = (await headers()).get("x-vercel-ip-country") === "US";
  return <Onboarding defaultUnits={us ? "us" : "metric"} />;
}
