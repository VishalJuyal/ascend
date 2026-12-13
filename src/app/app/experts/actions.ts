"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { appData } from "@/lib/app-data";
import { PAYOUT, periodStart, tier, type ExpertStats } from "@/lib/experts";
import { admin, currentUser } from "@/lib/supabase/server";

export async function bookCall(expertId: string, startsAt: string): Promise<{ error?: string; id?: string }> {
  const input = z.object({ expertId: z.uuid(), startsAt: z.iso.datetime() }).safeParse({ expertId, startsAt });
  if (!input.success) return { error: "That slot doesn't look right." };
  const { user, sub, access } = await appData();
  if (!access.callsPerMonth) return { error: "Calls come with the Coach plans." };
  if (Date.parse(startsAt) < Date.now() + 2 * 3600_000) return { error: "Pick a slot at least 2 hours from now." };

  const db = admin();
  const { data: expert } = await db.from("experts").select("kind, calls_done, rating_sum, rating_count, verified").eq("id", expertId).single();
  if (!expert?.verified) return { error: "This expert isn't taking calls right now." };
  const cost = PAYOUT[tier(expert as ExpertStats)].credits;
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
  await db.from("bookings").update({ rating: input.stars }).eq("id", input.bookingId);
  const { data: e } = await db.from("experts").select("rating_sum, rating_count").eq("id", b.expert_id).single();
  if (e) await db.from("experts").update({ rating_sum: e.rating_sum + input.stars, rating_count: e.rating_count + 1 }).eq("id", b.expert_id);
  revalidatePath("/app/experts");
}

// The expert marks a call done (creates their payout at today's tier) or a no-show.
export async function closeCall(bookingId: string, outcome: "done" | "no_show") {
  const input = z.object({ bookingId: z.uuid(), outcome: z.enum(["done", "no_show"]) }).parse({ bookingId, outcome });
  const { user } = await currentUser();
  if (!user) throw new Error("Signed out");
  const db = admin();
  const { data: b } = await db.from("bookings").select("id, status, starts_at, experts(id, user_id, kind, calls_done, rating_sum, rating_count)").eq("id", input.bookingId).single();
  const expert = b?.experts as unknown as (ExpertStats & { id: string; user_id: string }) | null;
  if (!b || !expert || expert.user_id !== user.id || b.status !== "booked") throw new Error("Can't close this call");
  if (Date.parse(b.starts_at) > Date.now()) throw new Error("This call hasn't started yet");
  await db.from("bookings").update({ status: input.outcome }).eq("id", b.id);
  if (input.outcome === "done") {
    const t = tier(expert);
    await db.from("payouts").insert({ expert_id: expert.id, booking_id: b.id, tier: t, amount_usd: PAYOUT[t].usd, amount_inr: PAYOUT[t].inr });
    await db.from("experts").update({ calls_done: expert.calls_done + 1 }).eq("id", expert.id);
  }
  revalidatePath("/app/experts/dashboard");
}
