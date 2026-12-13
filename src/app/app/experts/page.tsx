import { ArrowRight, Users } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui";
import { appData } from "@/lib/app-data";
import { periodStart } from "@/lib/experts";
import { ExpertSummary, type Expert } from "./_components/expert-card";
import { RateCall } from "./_components/rate-call";

export const metadata: Metadata = { title: "Experts" };

export default async function ExpertsPage() {
  const { supabase, user, sub, access, profile } = await appData();
  const [{ data: experts }, { data: bookings }, { data: mine }] = await Promise.all([
    supabase.from("experts").select("*").eq("verified", true).order("calls_done", { ascending: false }),
    supabase.from("bookings").select("id, starts_at, status, credits, meet_url, rating, created_at, experts(name)").eq("user_id", user.id).order("starts_at"),
    supabase.from("experts").select("id").eq("user_id", user.id).maybeSingle(),
  ]);
  const since = periodStart(sub?.current_period_end ?? null).getTime();
  const used = (bookings ?? []).filter((b) => b.status !== "cancelled" && Date.parse(b.created_at) >= since).reduce((a, b) => a + b.credits, 0);
  const upcoming = (bookings ?? []).filter((b) => b.status === "booked");
  const toRate = (bookings ?? []).filter((b) => b.status === "done" && !b.rating);
  const when = (iso: string) => new Date(iso).toLocaleString("en-US", { timeZone: profile.timezone, weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-[30px] leading-tight">Experts</h1>
        <p className="mt-1 text-ink-2">Real, verified coaches, dietitians and doctors. 30-minute video calls.</p>
      </header>

      {mine && <Link href="/app/experts/dashboard" className="flex items-center justify-between rounded-2xl bg-ink px-4 py-3 text-paper">Your expert dashboard <ArrowRight size={18} /></Link>}

      {access.callsPerMonth ? (
        <p className="rounded-2xl bg-mist px-4 py-3 text-sm tnum">
          <strong>{Math.max(0, access.callsPerMonth - used)} of {access.callsPerMonth}</strong> calls left this billing month
        </p>
      ) : (
        <div className="rounded-3xl bg-mist p-5">
          <h2 className="text-lg">Talk to a human when you want one</h2>
          <p className="mt-1 text-sm text-ink-2">Calls come with Coach: 2 video calls a month. Allergies, plateaus, form: ask a real expert.</p>
          <ButtonLink href="/app/upgrade" className="mt-4">See the Coach plan</ButtonLink>
        </div>
      )}

      {toRate.map((b) => <RateCall key={b.id} id={b.id} name={(b.experts as unknown as { name: string }).name} />)}

      {upcoming.length > 0 && (
        <section>
          <h2 className="text-lg">Your calls</h2>
          <ul className="mt-3 space-y-2">
            {upcoming.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 rounded-2xl border border-line p-4">
                <div>
                  <p className="font-semibold">{(b.experts as unknown as { name: string }).name}</p>
                  <p className="text-sm text-ink-2 tnum">{when(b.starts_at)}</p>
                </div>
                <a href={b.meet_url} target="_blank" rel="noreferrer" className="text-sm font-semibold underline">Join call</a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {experts?.length ? (
        <ul className="space-y-3">
          {(experts as Expert[]).map((e) => (
            <li key={e.id}>
              <Link href={`/app/experts/${e.id}`} className="block rounded-3xl border border-line p-4 transition hover:border-ink active:scale-[0.99]">
                <ExpertSummary e={e} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-3xl border border-dashed border-line p-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-mist"><Users size={26} /></span>
          <h2 className="mt-4 text-lg">Our first experts are being verified</h2>
          <p className="mt-1 text-sm text-ink-2">We check every ID and certificate by hand, so this takes a little while.</p>
        </div>
      )}

      <p className="text-center text-sm text-ink-2">
        Coach, dietitian or doctor? <Link href="/experts/apply" className="font-semibold underline">Become an Ascend expert</Link>
      </p>
    </div>
  );
}
