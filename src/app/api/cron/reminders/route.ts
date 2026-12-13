import type { MonthPlan } from "@/lib/month";
import type { Slot } from "@/lib/numbers";
import { access, type Sub } from "@/lib/plans";
import { sendPush, type PushSub } from "@/lib/push";
import { admin } from "@/lib/supabase/server";
import { daysBetween, dueReminders, isDue, localDate, type MealTimes } from "@/lib/time";
import { weekday, weekPlan } from "@/lib/workouts";

const LABEL: Record<Slot, string> = { breakfast: "Breakfast", lunch: "Lunch", snack: "Snack", dinner: "Dinner" };

// Called every 5 minutes by Supabase pg_cron. Sends each due meal and workout reminder once.
export async function POST(req: Request) {
  if (req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) return new Response("Unauthorized", { status: 401 });
  const db = admin();
  const { data: subs } = await db.from("push_subscriptions").select("endpoint, p256dh, auth, user_id");
  if (!subs?.length) return Response.json({ sent: 0 });
  const ids = [...new Set(subs.map((s) => s.user_id))];
  const [{ data: profiles }, { data: paid }, { data: plans }] = await Promise.all([
    db.from("profiles").select("id, goal, meal_times, workout_days, workout_time, timezone, trial_started_at").in("id", ids),
    db.from("subscriptions").select("user_id, plan, status, current_period_end").in("user_id", ids),
    db.from("month_plans").select("user_id, starts_on, library, schedule").in("user_id", ids).order("starts_on", { ascending: false }),
  ]);

  const now = new Date();
  let sent = 0;
  for (const p of profiles ?? []) {
    if (access(p.trial_started_at, (paid?.find((s) => s.user_id === p.id) ?? null) as Sub, now).locked) continue;
    const today = localDate(p.timezone, now);
    const notify = async (slot: string, msg: { title: string; body: string; url: string }) => {
      // The insert is the lock: if a row already exists, this reminder went out.
      const { error } = await db.from("reminder_sends").insert({ user_id: p.id, day: today, slot });
      if (error) return;
      for (const s of subs.filter((x) => x.user_id === p.id) as (PushSub & { user_id: string })[]) {
        const r = await sendPush(s, { ...msg, tag: `${today}-${slot}` });
        if (r === "gone") await db.from("push_subscriptions").delete().eq("endpoint", s.endpoint);
        if (r === "sent") sent++;
      }
    };

    const plan = plans?.find((x) => x.user_id === p.id) as (MonthPlan & { user_id: string }) | undefined;
    const day = plan ? daysBetween(plan.starts_on, today) : -1;
    if (plan && day >= 0 && day <= 29) {
      for (const slot of dueReminders(p.meal_times as MealTimes, p.timezone, now)) {
        const meal = plan.library[slot][plan.schedule[day][slot]];
        await notify(slot, { title: `${LABEL[slot]} in 1 hour`, body: `${meal.name}. About ${meal.prep_min} min to make, so you can start prepping.`, url: "/app/today" });
      }
    }

    const workout = weekPlan(p.workout_days, p.goal)[weekday(today)];
    if (workout && isDue(p.workout_time, 30, p.timezone, now)) {
      await notify("workout", { title: "Workout in 30 minutes", body: `${workout.title}: ${workout.items.length} exercises, about ${workout.minutes} min. Time to get ready.`, url: "/app/train" });
    }
  }
  return Response.json({ sent });
}
