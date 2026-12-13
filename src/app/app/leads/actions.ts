"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { salesUser } from "@/lib/app-data";
import { HEADLINE, type ExpertKind } from "@/lib/experts";
import { notifyUser } from "@/lib/push";
import { admin } from "@/lib/supabase/server";

type Result = { error?: string };

// The first reviewer wins: a double tap or a teammate's click on the same lead changes nothing.
async function review(id: string, status: "approved" | "rejected") {
  const db = admin();
  const { data } = await db.from("expert_applications").update({ status, reviewed_at: new Date().toISOString() }).eq("id", id).eq("status", "new").select().maybeSingle();
  return { db, app: data as { user_id: string; name: string; kind: ExpertKind; country: string; timezone: string } | null };
}

// Approval makes them a verified expert. They stay hidden from members until they add a bio and hours.
export async function approveApplication(id: string): Promise<Result> {
  if (!z.uuid().safeParse(id).success) return { error: "That lead doesn't look right." };
  if (!(await salesUser())) return { error: "Only the sales team can review leads." };
  const { db, app } = await review(id, "approved");
  if (!app) return { error: "Someone already reviewed this lead. Refresh to see it." };
  const [{ data: existing }, { data: u }] = await Promise.all([
    db.from("experts").select("id").eq("user_id", app.user_id).maybeSingle(),
    db.auth.admin.getUserById(app.user_id),
  ]);
  const { error } = existing
    ? await db.from("experts").update({ verified: true }).eq("id", existing.id)
    : await db.from("experts").insert({
        user_id: app.user_id, name: app.name, kind: app.kind, headline: HEADLINE[app.kind], bio: "", country: app.country,
        timezone: app.timezone, photo_url: u.user?.user_metadata?.avatar_url ?? null, verified: true,
      });
  if (error) {
    await db.from("expert_applications").update({ status: "new", reviewed_at: null }).eq("id", id); // back in the queue
    return { error: "Couldn't create the expert. Please try again." };
  }
  after(() => notifyUser(app.user_id, { title: "You're approved on Ascend", body: "Add a short bio and your weekly hours, and members can start booking you.", url: "/app/expert/profile" }));
  revalidatePath("/app/leads");
  return {};
}

export async function rejectApplication(id: string): Promise<Result> {
  if (!z.uuid().safeParse(id).success) return { error: "That lead doesn't look right." };
  if (!(await salesUser())) return { error: "Only the sales team can review leads." };
  const { app } = await review(id, "rejected");
  if (!app) return { error: "Someone already reviewed this lead. Refresh to see it." };
  revalidatePath("/app/leads");
  return {};
}
