"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { callTime } from "@/lib/experts";
import { notifyUser } from "@/lib/push";
import { admin, currentUser } from "@/lib/supabase/server";

type Booking = { id: string; user_id: string; status: string; starts_at: string; experts: { user_id: string | null; name: string; timezone: string } | null };

// Either side can cancel: the member up to 2 hours before, the expert any time before the start.
// Either way the member gets the call back. A member's cancel frees the slot; an expert's keeps it taken, as they can't make it.
export async function cancelCall(bookingId: string): Promise<{ error?: string }> {
  const id = z.uuid().safeParse(bookingId);
  if (!id.success) return { error: "That call doesn't look right." };
  const { user } = await currentUser();
  if (!user) return { error: "Please sign in again." };
  const db = admin();
  const { data } = await db.from("bookings").select("id, user_id, status, starts_at, experts(user_id, name, timezone)").eq("id", id.data).maybeSingle();
  const b = data as unknown as Booking | null;
  const byExpert = !!b?.experts?.user_id && b.experts.user_id === user.id;
  if (!b || !b.experts || (b.user_id !== user.id && !byExpert)) return { error: "We couldn't find that call." };
  if (b.status !== "booked") return { error: "This call is already closed." };
  const left = Date.parse(b.starts_at) - Date.now();
  if (left <= 0) return { error: "This call has already started." };
  if (!byExpert && left < 2 * 3600_000) return { error: "Calls can be cancelled up to 2 hours before they start." };

  // Only the first tap wins, so a double tap can't notify twice.
  const { data: changed } = await db.from("bookings").update({ status: byExpert ? "expert_cancelled" : "cancelled" }).eq("id", b.id).eq("status", "booked").select("id");
  if (!changed?.length) return {};
  const expert = b.experts;
  after(async () => {
    if (byExpert) {
      const { data: p } = await db.from("profiles").select("timezone").eq("id", b.user_id).maybeSingle();
      await notifyUser(b.user_id, {
        title: "Your call was cancelled",
        body: `${expert.name} can't make ${callTime(b.starts_at, p?.timezone ?? "UTC")}. The call is back in your monthly allowance; book another time.`,
        url: "/app/experts", tag: `booking-${b.id}`,
      });
    } else if (expert.user_id) {
      await notifyUser(expert.user_id, { title: "A call was cancelled", body: `${callTime(b.starts_at, expert.timezone)} is open again.`, url: "/app/expert/calls", tag: `booking-${b.id}` });
    }
  });
  revalidatePath("/app/experts");
  revalidatePath("/app/expert/calls");
  return {};
}
