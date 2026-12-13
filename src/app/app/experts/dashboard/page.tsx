import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { appData } from "@/lib/app-data";
import { PAYOUT, rating, tier } from "@/lib/experts";
import type { Expert } from "../_components/expert-card";
import { CloseCall } from "../_components/close-call";

export const metadata: Metadata = { title: "Expert dashboard" };

const started = (iso: string) => Date.parse(iso) < Date.now();

export default async function DashboardPage() {
  const { supabase, user } = await appData();
  const { data: e } = await supabase.from("experts").select("*").eq("user_id", user.id).maybeSingle<Expert & { verified: boolean }>();
  if (!e) redirect("/app/experts");
  const monthStart = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)).toISOString();
  const [{ data: calls }, { data: payouts }] = await Promise.all([
    supabase.from("bookings").select("id, starts_at, status").eq("expert_id", e.id).eq("status", "booked").order("starts_at"),
    supabase.from("payouts").select("amount_usd, amount_inr, created_at, paid_at").eq("expert_id", e.id).gte("created_at", monthStart),
  ]);
  const t = tier(e);
  const usd = (payouts ?? []).reduce((a, p) => a + Number(p.amount_usd), 0);
  const inr = (payouts ?? []).reduce((a, p) => a + p.amount_inr, 0);
  const when = (iso: string) => new Date(iso).toLocaleString("en-US", { timeZone: e.timezone, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  return (
    <div className="space-y-5">
      <h1 className="text-[30px] leading-tight">Your dashboard</h1>
      {!e.verified && <p className="rounded-2xl bg-mist px-4 py-3 text-sm">You&apos;re not live yet. We&apos;ll verify your documents and switch you on.</p>}
      <section className="grid grid-cols-2 gap-3 rounded-3xl bg-ink p-5 text-paper">
        <div>
          <p className="text-xs text-paper/60">Earned this month</p>
          <p className="text-2xl font-extrabold text-volt tnum">${usd.toFixed(0)}</p>
          <p className="text-xs text-paper/60 tnum">₹{inr.toLocaleString("en-IN")} for India calls</p>
        </div>
        <div>
          <p className="text-xs text-paper/60">Your tier</p>
          <p className="text-2xl font-extrabold tnum">{PAYOUT[t].label}</p>
          <p className="text-xs text-paper/60 tnum">${PAYOUT[t].usd} / ₹{PAYOUT[t].inr} per call · {rating(e).toFixed(1)} rating</p>
        </div>
      </section>
      <p className="text-sm text-ink-2">
        Rising: 20+ calls and a 4.3+ rating ($9). Top: 100+ calls and 4.7+ ($12). Paid out at the start of each month.
      </p>
      <section>
        <h2 className="text-lg">Upcoming calls</h2>
        {!calls?.length && <p className="mt-2 text-sm text-ink-2">No calls booked yet. Share your profile with your followers to fill your week.</p>}
        <ul className="mt-3 space-y-2">
          {(calls ?? []).map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line p-4">
              <p className="text-sm tnum">{when(c.starts_at)}</p>
              {started(c.starts_at) && <CloseCall id={c.id} />}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
