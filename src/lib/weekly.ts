import type { SupabaseClient } from "@supabase/supabase-js";
import { sendEmail, stopLinks } from "./email";
import { groceries } from "./groceries";
import type { MonthPlan } from "./month";
import type { Slot } from "./numbers";
import type { Profile } from "./profile";
import { MOOD, progress, type Progress } from "./progress";
import { addDays, daysBetween, localDate, localMinutes } from "./time";
import { weekday, weekPlan } from "./workouts";

// The weekly report email, sent on Sunday evening: the week in numbers (the same as Progress on Me), up to two things to
// try next week and the grocery list for the next 7 days.
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)}`;
const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

export function weeklyEmail({ name, p, items, site, stop }: { name: string | null; p: Progress; items: number | null; site: string; stop: string }) {
  const rows: [string, string][] = [
    ["Meals ticked", `${p.meals.ticked} of ${p.meals.due}`],
    ["Workouts", `${p.workouts.done} of ${p.workouts.planned}`],
    ["Streak", plural(p.streak, "day")],
  ];
  if (p.weight) rows.push(["Weight", `${p.weight.latest} kg${p.weight.points.length > 1 ? ` (${signed(p.weight.change)} kg in ${plural(p.weight.weeks || 1, "week")})` : ""}`]);
  if (p.form) rows.push(["Form score", `${p.form.score} · ${p.form.name}`]);
  // Tips are written for Progress on Me, which has the weight form "below".
  const tips = p.tips.slice(0, 2).map((t) => ({ text: t.text.replace(/ below\.$/, " on Me."), href: `${site}${t.href?.startsWith("#") ? `/app/me${t.href}` : (t.href ?? "/app/today")}` }));
  const subject = p.meals.due ? `Your week: ${p.meals.ticked} of ${p.meals.due} meals, ${p.workouts.done} of ${p.workouts.planned} workouts` : "Your first week on Ascend starts now";
  const hi = name ? `Hi ${name.split(" ")[0]},` : "Hi,";
  const groceries = `${site}/app/today/groceries`;

  const text = [
    hi, "", MOOD[p.mood][0], "", ...rows.map(([k, v]) => `${k}: ${v}`), "",
    ...(tips.length ? ["For next week:", ...tips.map((t) => `- ${t.text}`), ""] : []),
    ...(items ? [`Your grocery list for the next 7 days: ${plural(items, "thing")} to buy. ${groceries}`, ""] : []),
    `Your progress: ${site}/app/me`, "",
    `You get this every Sunday because you have an Ascend plan. Stop these emails: ${stop}`,
  ].join("\n");

  const font = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const html = `<!doctype html><html><body style="margin:0;background:#f6f7f5;${font};color:#14161a">
<div style="display:none;max-height:0;overflow:hidden">${esc(rows.slice(0, 2).map(([k, v]) => `${k}: ${v}`).join(" · "))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f7f5"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border-radius:24px">
<tr><td style="padding:28px 24px 8px">
<p style="margin:0;font-size:18px;font-weight:800;letter-spacing:-0.02em">Ascend</p>
<p style="margin:24px 0 4px;font-size:15px;color:#5b6068">${esc(hi)}</p>
<h1 style="margin:0;font-size:28px;line-height:1.15;letter-spacing:-0.02em">${esc(MOOD[p.mood][0])}</h1>
</td></tr>
<tr><td style="padding:16px 24px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#14161a;border-radius:20px;color:#ffffff">
${rows.map(([k, v], i) => `<tr><td style="padding:${i ? 10 : 18}px 20px ${i === rows.length - 1 ? 18 : 10}px;font-size:14px;color:#b9bcc1;white-space:nowrap">${esc(k)}</td><td align="right" style="padding:${i ? 10 : 18}px 20px ${i === rows.length - 1 ? 18 : 10}px;font-size:16px;font-weight:700">${esc(v)}</td></tr>`).join("\n")}
</table>
</td></tr>
${tips.length ? `<tr><td style="padding:8px 24px">
<p style="margin:0 0 8px;font-size:17px;font-weight:700">For next week</p>
${tips.map((t) => `<p style="margin:0 0 10px;font-size:15px;line-height:1.45"><a href="${esc(t.href)}" style="color:#14161a">${esc(t.text)}</a></p>`).join("\n")}
</td></tr>` : ""}
${items ? `<tr><td style="padding:12px 24px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f7f5;border-radius:20px"><tr><td style="padding:18px 20px">
<p style="margin:0;font-size:17px;font-weight:700">Your grocery list is ready</p>
<p style="margin:4px 0 14px;font-size:15px;color:#5b6068">${esc(plural(items, "thing"))} to buy for your next 7 days of meals, added up.</p>
<a href="${esc(groceries)}" style="display:inline-block;background:#c6f432;color:#14161a;font-weight:700;font-size:15px;text-decoration:none;padding:12px 22px;border-radius:999px">See grocery list</a>
</td></tr></table>
</td></tr>` : ""}
<tr><td style="padding:12px 24px 28px"><a href="${esc(site)}/app/me" style="font-size:15px;font-weight:600;color:#14161a">See all your progress</a></td></tr>
</table>
<p style="max-width:480px;margin:16px auto 0;font-size:12px;line-height:1.5;color:#8b9097">You get this every Sunday because you have an Ascend plan. <a href="${esc(stop)}" style="color:#8b9097">Stop these emails</a>, or turn them off in <a href="${esc(site)}/app/me?tab=account" style="color:#8b9097">Me</a>.</p>
</td></tr></table></body></html>`;
  return { subject, text, html };
}

/** Sunday from 6 pm in the member's own time zone: when the weekly report goes out. */
export const reportDue = (tz: string, now: Date) => weekday(localDate(tz, now)) === 6 && localMinutes(tz, now) >= 18 * 60;

/** Builds a member's weekly report from their own rows and sends it. db: any client that can read them. */
export async function sendWeekly(db: SupabaseClient, profile: Profile, to: string, now = new Date()) {
  const date = localDate(profile.timezone, now);
  const rows = await Promise.all([
    db.from("meal_logs").select("day, slot").eq("user_id", profile.id).gte("day", addDays(date, -34)),
    db.from("workout_logs").select("day").eq("user_id", profile.id).gte("day", addDays(date, -34)),
    db.from("weight_logs").select("day, weight_kg").eq("user_id", profile.id).gte("day", addDays(date, -182)).order("day"),
    db.from("form_checks").select("exercise, score").eq("user_id", profile.id).order("created_at", { ascending: false }).limit(12),
    db.from("month_plans").select("id, starts_on, library, schedule").eq("user_id", profile.id).order("starts_on", { ascending: false }).order("created_at", { ascending: false }).limit(1).maybeSingle<MonthPlan>(),
  ]);
  const failed = rows.find((r) => r.error)?.error;
  if (failed) throw new Error(failed.message);
  const [meals, workouts, weights, checks, { data: plan }] = rows;
  const meal: Record<string, Slot[]> = {};
  for (const m of meals.data ?? []) (meal[m.day] ??= []).push(m.slot as Slot);
  const p = progress({
    today: date,
    minutes: localMinutes(profile.timezone, now),
    since: localDate(profile.timezone, new Date(profile.trial_started_at)),
    startMinutes: localMinutes(profile.timezone, new Date(profile.trial_started_at)),
    mealTimes: profile.meal_times,
    meals: meal,
    workouts: (workouts.data ?? []).map((w) => w.day as string),
    week: weekPlan(profile.workout_days, profile.goal, profile.sex, profile.workout_place).map(Boolean),
    weights: (weights.data ?? []).map((w) => ({ day: w.day as string, kg: Number(w.weight_kg) })),
    checks: checks.data ?? [],
    goal: profile.goal,
    planKg: Number(profile.weight_kg),
  });
  const day = plan ? daysBetween(plan.starts_on, date) : 30;
  const from = Math.max(0, day);
  const items = plan && day <= 29 ? groceries(plan, from, Math.min(7, 30 - from)).buy.length : null;
  const site = process.env.NEXT_PUBLIC_SITE_URL!;
  const stop = stopLinks(site, profile.id);
  return sendEmail({ to, ...weeklyEmail({ name: profile.name, p, items, site, stop: stop.page }), oneClick: stop.oneClick });
}
