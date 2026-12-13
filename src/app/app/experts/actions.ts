"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { appData } from "@/lib/app-data";
import { callTime, openSlots, PAYOUT, periodStart, tier, type Expert } from "@/lib/experts";
import { notifyUser } from "@/lib/push";
import { admin, currentUser } from "@/lib/supabase/server";

export async function bookCall(expertId: string, startsAt: string): Promise<{ error?: string; id?: string }> {
  const input = z.object({ expertId: z.uuid(), startsAt: z.iso.datetime() }).safeParse({ expertId, startsAt });
  if (!input.success) return { error: "That slot doesn't look right." };
  const { user, sub, access, profile } = await appData();
  if (!access.callsPerMonth) return { error: "Calls come with the Coach plan." };
  if (Date.parse(startsAt) < Date.now() + 2 * 3600_000) return { error: "Pick a slot at least 2 hours from now." };

  const db = admin();
  const { data: expert } = await db.from("experts").select("*").eq("id", expertId).maybeSingle<Expert>();
  if (!expert?.verified) return { error: "This expert isn't taking calls right now." };
  if (expert.user_id === user.id) return { error: "That's your own profile. Members book you from here." };
  // Only times inside the expert's current hours; taken slots are caught by the unique index below.
  if (!openSlots(expert.availability, expert.timezone, []).some((d) => d.getTime() === Date.parse(startsAt))) return { error: "That time isn't open any more. Pick another one." };
  const cost = PAYOUT[tier(expert)].credits;
  const id = crypto.randomUUID();
  const { data, error } = await db.rpc("book_call", {
    p_user: user.id, p_expert: expertId, p_starts: startsAt, p_cost: cost, p_allow: access.callsPerMonth,
    p_since: periodStart(sub?.current_period_end ?? null).toISOString(),
    p_meet: `https://meet.jit.si/ascend-${id}`,
  });
  if (error) {
    if (error.message.includes("out_of_calls")) return { error: "You've used this month's calls. They refill with your next billing month." };
    if (error.code === "23505") return { error: "Someone just took that slot. Pick another one." };
    return { error: "Couldn't book. Please try again." };
  }
  const owner = expert.user_id;
  if (owner) {
    const who = profile.name?.split(" ")[0] ?? "an Ascend member";
    after(() => notifyUser(owner, { title: "New call booked", body: `${callTime(startsAt, expert.timezone)} with ${who}. The video link is in your Calls tab.`, url: "/app/expert/calls", tag: `booking-${data}` }));
  }
  revalidatePath("/app/experts");
  return { id: data as string };
}

export async function rateCall(bookingId: string, stars: number) {
  const input = z.object({ bookingId: z.uuid(), stars: z.number().int().min(1).max(5) }).parse({ bookingId, stars });
  const { user } = await currentUser();
  if (!user) throw new Error("Signed out");
  const db = admin();
  const { data: b } = await db.from("bookings").select("expert_id, status, rating, user_id").eq("id", input.bookingId).single();
  if (!b || b.user_id !== user.id || b.status !== "done" || b.rating) throw new Error("Can't rate this call");
  // Only the first rating counts, so a double tap can't rate twice.
  const { data: changed } = await db.from("bookings").update({ rating: input.stars }).eq("id", input.bookingId).is("rating", null).select("id");
  if (!changed?.length) return;
  const { data: e } = await db.from("experts").select("rating_sum, rating_count").eq("id", b.expert_id).single();
  if (e) await db.from("experts").update({ rating_sum: e.rating_sum + input.stars, rating_count: e.rating_count + 1 }).eq("id", b.expert_id);
  // No revalidatePath: refreshing the tab would unmount the card before its thank-you shows. The next visit is fresh anyway.
}
