import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui";
import { appData } from "@/lib/app-data";
import { DAILY_LIMIT, MENU_NOTE } from "@/lib/chat";
import { Chat, type Message } from "./_components/chat";

export const metadata: Metadata = { title: "Ascend AI" };

const dayAgo = () => new Date(Date.now() - 86_400_000).toISOString();

export default async function AiPage() {
  const { supabase, profile, access } = await appData();
  if (access.locked) {
    return (
      <div className="stagger">
        <h1 className="text-[30px] leading-tight">Your free days are up</h1>
        <p className="mt-2 text-ink-2">Ascend AI, like your meal plan, workouts and reminders, comes with Pro and Coach.</p>
        <ButtonLink href="/app/upgrade" size="lg" className="mt-6 w-full">See plans</ButtonLink>
      </div>
    );
  }
  const [{ data, error }, { count }] = await Promise.all([
    supabase.from("ai_messages").select("id, role, content").order("id", { ascending: false }).limit(60),
    supabase.from("ai_messages").select("id", { count: "exact", head: true }).eq("role", "user").gte("created_at", dayAgo()),
  ]);
  if (error) throw new Error(error.message);
  return <Chat messages={(data as Message[]).reverse()} name={profile.name?.split(" ")[0] ?? null} left={Math.max(0, DAILY_LIMIT - (count ?? 0))} limit={DAILY_LIMIT} menuNote={MENU_NOTE} />;
}
