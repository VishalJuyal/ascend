import { notFound } from "next/navigation";
import { ExpertSummary } from "@/components/expert-card";
import { appData } from "@/lib/app-data";
import { openSlots, type Expert } from "@/lib/experts";
import { admin } from "@/lib/supabase/server";
import { BookSlots } from "../_components/book-slots";

export default async function ExpertPage({ params }: PageProps<"/app/experts/[id]">) {
  const { id } = await params;
  const { supabase, profile, access } = await appData();
  const { data: e } = await supabase.from("experts").select("*").eq("id", id).eq("verified", true).maybeSingle<Expert>();
  if (!e) notFound();
  // Other people's bookings are hidden by RLS, so read just the taken times server-side.
  const { data: taken } = await admin().from("bookings").select("starts_at").eq("expert_id", id).neq("status", "cancelled").gte("starts_at", new Date().toISOString());
  const slots = openSlots(e.availability, e.timezone, (taken ?? []).map((t) => t.starts_at)).map((d) => d.toISOString());
  return (
    <div className="stagger space-y-5">
      <ExpertSummary e={e} />
      <p className="whitespace-pre-line text-[15px] leading-relaxed">{e.bio}</p>
      {e.kind === "doctor" && <p className="rounded-2xl bg-mist px-4 py-3 text-xs text-ink-2">Doctors on Ascend give general wellness advice in their licensed country. No diagnosis or prescriptions on calls.</p>}
      <BookSlots expertId={e.id} slots={slots} timezone={profile.timezone} canBook={access.callsPerMonth > 0} />
    </div>
  );
}
