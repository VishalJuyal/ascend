import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui";
import { appData } from "@/lib/app-data";
import { Chat, type Message } from "./_components/chat";

export const metadata: Metadata = { title: "Ascend AI" };

export default async function AiPage() {
  const { supabase, profile, access } = await appData();
  if (access.locked) {
    return (
      <div className="stagger">
        <h1 className="text-[30px] leading-tight">Your 3 free days are up</h1>
        <p className="mt-2 text-ink-2">Ascend AI, like your meal plan, workouts and reminders, comes with Pro and Coach.</p>
        <ButtonLink href="/app/upgrade" size="lg" className="mt-6 w-full">See plans</ButtonLink>
      </div>
    );
  }
  const { data, error } = await supabase.from("ai_messages").select("id, role, content").order("id", { ascending: false }).limit(60);
  if (error) throw new Error(error.message);
  return <Chat messages={(data as Message[]).reverse()} name={profile.name?.split(" ")[0] ?? null} />;
}
