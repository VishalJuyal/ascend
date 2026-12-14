"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { PAYOUT, rangeToSlots, tier, WEEK, type ExpertStats } from "@/lib/experts";
import { notifyUser } from "@/lib/push";
import { admin, currentUser } from "@/lib/supabase/server";
import { validTimezone } from "@/lib/time";

// The expert marks a call done (creates their payout at today's tier) or a no-show.
export async function closeCall(bookingId: string, outcome: "done" | "no_show"): Promise<{ error?: string }> {
  const input = z.object({ bookingId: z.uuid(), outcome: z.enum(["done", "no_show"]) }).safeParse({ bookingId, outcome });
  if (!input.success) return { error: "That call doesn't look right." };
  const { user } = await currentUser();
  if (!user) return { error: "Please sign in again." };
  const db = admin();
  const { data: b } = await db.from("bookings").select("id, user_id, starts_at, experts(id, user_id, name, kind, calls_done, rating_sum, rating_count)").eq("id", input.data.bookingId).maybeSingle();
  const expert = b?.experts as unknown as (ExpertStats & { id: string; user_id: string | null; name: string }) | null;
  if (!b || !expert || expert.user_id !== user.id) return { error: "We couldn't find that call." };
  if (Date.parse(b.starts_at) > Date.now()) return { error: "You can close a call once it has started." };

  // Only the first tap wins, so a double tap can't pay twice.
  const { data: changed } = await db.from("bookings").update({ status: input.data.outcome }).eq("id", b.id).eq("status", "booked").select("id");
  if (changed?.length && input.data.outcome === "done") {
    const t = tier(expert);
    const { error } = await db.from("payouts").insert({ expert_id: expert.id, booking_id: b.id, tier: t, amount_usd: PAYOUT[t].usd, amount_inr: PAYOUT[t].inr });
    if (error) {
      await db.from("bookings").update({ status: "booked" }).eq("id", b.id); // no call marked done without its pay
      return { error: "Couldn't save that. Please try again." };
    }
    await db.from("experts").update({ calls_done: expert.calls_done + 1 }).eq("id", expert.id);
    after(() => notifyUser(b.user_id, { title: `How was your call with ${expert.name}?`, body: "Tap to rate it. Ratings help the best experts earn more.", url: "/app/experts", tag: `rate-${b.id}` }));
  }
  revalidatePath("/app/expert/calls");
  return {};
}

const time = z.string().regex(/^(([01]\d|2[0-3]):[03]0|24:00)$/);
const Profile = z.object({
  name: z.string().trim().min(2, { error: "Add your name." }).max(60),
  handle: z.string().trim().toLowerCase().regex(/^$|^[a-z0-9_]{3,30}$/, { error: "Short link: 3 to 30 letters, numbers or _." }),
  headline: z.string().trim().min(5, { error: "Add a headline, like “Strength coach for busy people”." }).max(80, { error: "Keep the headline under 80 characters." }),
  bio: z.string().trim().min(40, { error: "Write a bio of at least 40 characters: who you help and how." }).max(1500, { error: "Keep the bio under 1,500 characters." }),
  languages: z.array(z.string().trim().min(2).max(30)).min(1, { error: "Add at least one language." }).max(6, { error: "Up to 6 languages." }),
  timezone: z.string().refine(validTimezone, { error: "Pick your timezone." }),
  hours: z.partialRecord(z.enum(WEEK), z.object({ from: time, to: time }).refine((h) => h.from < h.to, { error: "Each day's end time must be after its start." })),
});

// Profile and weekly hours. Members see the expert once there's at least one hour set.
export async function saveExpertProfile(raw: unknown): Promise<{ error?: string }> {
  const parsed = Profile.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { user } = await currentUser();
  if (!user) return { error: "Please sign in again." };
  const { hours, ...p } = parsed.data;
  const availability = Object.fromEntries(Object.entries(hours).map(([day, h]) => [day, rangeToSlots(h.from, h.to)]));
  const { data, error } = await admin().from("experts").update({ ...p, handle: p.handle || null, availability }).eq("user_id", user.id).select("id").maybeSingle();
  if (error?.code === "23505") return { error: "That short link is taken. Try another." };
  if (error || !data) return { error: "Couldn't save. Please try again." };
  revalidatePath("/app/expert/profile");
  revalidatePath(`/experts/${data.id}`); // the public pages are static
  if (p.handle) revalidatePath(`/c/${p.handle}`);
  return {};
}
