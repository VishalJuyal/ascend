import { emailOn } from "@/lib/email";
import { access, type Sub } from "@/lib/plans";
import type { Profile } from "@/lib/profile";
import { admin } from "@/lib/supabase/server";
import { localDate, validTimezone } from "@/lib/time";
import { reportDue, sendWeekly } from "@/lib/weekly";

export const maxDuration = 60;

// Called every hour by Supabase pg_cron. Sends each member's weekly report once, on Sunday evening their time.
export async function POST(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("Unauthorized", { status: 401 });
  if (!emailOn()) return Response.json({ sent: 0, off: true });
  const db = admin();
  const now = new Date();
  const { data: profiles, error } = await db.from("profiles").select("*").eq("weekly_email", true);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const due = (profiles as Profile[]).filter((p) => validTimezone(p.timezone) && reportDue(p.timezone, now));
  if (!due.length) return Response.json({ sent: 0 });
  const ids = due.map((p) => p.id);
  // shortcut: the first 1,000 accounts; page through listUsers once there are more.
  const [{ data: subs }, { data: list }] = await Promise.all([
    db.from("subscriptions").select("user_id, plan, status, current_period_end").in("user_id", ids),
    db.auth.admin.listUsers({ perPage: 1000 }),
  ]);
  let sent = 0;
  for (const p of due) {
    const user = list.users.find((u) => u.id === p.id);
    if (!user?.email || user.is_anonymous) continue; // a guest has no email yet
    if (access(p, (subs?.find((s) => s.user_id === p.id) ?? null) as Sub, now).locked) continue;
    // The insert is the lock: if the row exists, this week's report went out.
    const { error: taken } = await db.from("reminder_sends").insert({ user_id: p.id, day: localDate(p.timezone, now), slot: "weekly-email" });
    if (taken) continue;
    if (await sendWeekly(db, p, user.email, now).catch((e) => (console.error("Weekly report failed", p.id, e), false))) sent++;
    await new Promise((r) => setTimeout(r, 600)); // Resend allows 2 emails a second
  }
  return Response.json({ sent });
}
