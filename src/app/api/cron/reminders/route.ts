import type { MonthPlan } from "@/lib/month";
import type { Slot } from "@/lib/numbers";
import { access, type Sub } from "@/lib/plans";
import { sendPush, type PushSub } from "@/lib/push";
import { admin } from "@/lib/supabase/server";
import { daysBetween, dueReminders, localDate, type MealTimes } from "@/lib/time";

const LABEL: Record<Slot, string> = { breakfast: "Breakfast", lunch: "Lunch", snack: "Snack", dinner: "Dinner" };

// Called every 5 minutes by Supabase pg_cron. Sends each due meal reminder once.
export async function POST(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("Unauthorized", { status: 401 });
  const db = admin();
  const { data: subs } = await db.from("push_subscriptions").select("endpoint, p256dh, auth, user_id");
  if (!subs?.length) return Response.json({ sent: 0 });
  const ids = [...new Set(subs.map((s) => s.user_id))];
  const [{ data: profiles }, { data: paid }, { data: plans }] = await Promise.all([
    db.from("profiles").select("id, meal_times, timezone, trial_started_at").in("id", ids),
    db.from("subscriptions").select("user_id, plan, status, current_period_end").in("user_id", ids),
    db.from("month_plans").select("user_id, starts_on, library, schedule").in("user_id", ids).order("starts_on", { ascending: false }),
  ]);

  const now = new Date();
  let sent = 0;
  for (const p of profiles ?? []) {
    if (access(p.trial_started_at, (paid?.find((s) => s.user_id === p.id) ?? null) as Sub, now).locked) continue;
    const plan = plans?.find((x) => x.user_id === p.id) as (MonthPlan & { user_id: string }) | undefined;
    const today = localDate(p.timezone, now);
    const day = plan ? daysBetween(plan.starts_on, today) : -1;
    if (!plan || day < 0 || day > 29) continue;
    for (const slot of dueReminders(p.meal_times as MealTimes, p.timezone, now)) {
      // The insert is the lock: if a row already exists, this reminder went out.
      const { error } = await db.from("reminder_sends").insert({ user_id: p.id, day: today, slot });
      if (error) continue;
      const meal = plan.library[slot][plan.schedule[day][slot]];
      const msg = { title: `${LABEL[slot]} in 1 hour`, body: `${meal.name}. About ${meal.prep_min} min to make, so you can start prepping.`, url: "/app", tag: `${today}-${slot}` };
      for (const s of subs.filter((x) => x.user_id === p.id) as (PushSub & { user_id: string })[]) {
        const r = await sendPush(s, msg);
        if (r === "gone") await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
        if (r === "sent") sent++;
      }
    }
  }
  return Response.json({ sent });
}
