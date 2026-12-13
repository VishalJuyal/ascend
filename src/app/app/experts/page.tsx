import { ArrowRight, Users } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { CancelCall } from "@/components/cancel-call";
import { ExpertSummary } from "@/components/expert-card";
import { ButtonLink } from "@/components/ui";
import { appData } from "@/lib/app-data";
import { callTime, hasHours, periodStart, type Expert } from "@/lib/experts";
import { RateCall } from "./_components/rate-call";

export const metadata: Metadata = { title: "Experts" };

// Calls stay listed until an hour after the start, so someone running late still finds the link.
const showCall = (b: { status: string; starts_at: string }) => b.status === "booked" && Date.parse(b.starts_at) > Date.now() - 3600_000;
// Members can cancel up to 2 hours before, so the expert's day stays plannable (cancelCall checks this too).
const canCancel = (startsAt: string) => Date.parse(startsAt) - Date.now() > 2 * 3600_000;

export default async function ExpertsPage() {
  const { supabase, user, sub, access, profile } = await appData();
  const [{ data: experts }, { data: bookings }, { data: mine }] = await Promise.all([
    supabase.from("experts").select("*").eq("verified", true).order("calls_done", { ascending: false }),
    supabase.from("bookings").select("id, starts_at, status, credits, meet_url, rating, created_at, experts(name)").eq("user_id", user.id).order("starts_at"),
    supabase.from("experts").select("id").eq("user_id", user.id).maybeSingle(),
  ]);
  const since = periodStart(sub?.current_period_end ?? null).getTime();
  const used = (bookings ?? []).filter((b) => !["cancelled", "expert_cancelled"].includes(b.status) && Date.parse(b.created_at) >= since).reduce((a, b) => a + b.credits, 0);
  const upcoming = (bookings ?? []).filter(showCall);
  const toRate = (bookings ?? []).filter((b) => b.status === "done" && !b.rating);
  const nameOf = (b: { experts: unknown }) => (b.experts as { name: string } | null)?.name ?? "your expert";
  // The coach whose link they joined through comes first; experts still setting up their hours stay hidden.
  const coach = profile.referred_by;
  const listed = ((experts ?? []) as Expert[]).filter((e) => hasHours(e.availability) || e.id === coach).sort((a, b) => Number(b.id === coach) - Number(a.id === coach));

  return (
    <div className="stagger space-y-5">
      <header>
        <h1 className="text-[30px] leading-tight">Experts</h1>
        <p className="mt-1 text-ink-2">Real, verified coaches, dietitians and doctors. 30-minute video calls.</p>
      </header>

      {mine && (
        <Link href="/app/expert/calls" className="flex items-center justify-between rounded-2xl bg-ink px-4 py-3 text-paper">
          Open your expert app <ArrowRight size={18} />
        </Link>
      )}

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

      {toRate.map((b) => <RateCall key={b.id} id={b.id} name={nameOf(b)} />)}

      {upcoming.length > 0 && (
        <section>
          <h2 className="text-lg">Your calls</h2>
          <ul className="mt-3 space-y-2">
            {upcoming.map((b) => (
              <li key={b.id} className="rounded-2xl border border-line p-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold">{nameOf(b)}</p>
                    <p className="text-sm text-ink-2 tnum">{callTime(b.starts_at, profile.timezone)}</p>
                  </div>
                  <a href={b.meet_url} target="_blank" rel="noreferrer" className="shrink-0 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper">Join call</a>
                </div>
                {canCancel(b.starts_at) && <CancelCall id={b.id} note="Your call goes back to your monthly allowance." />}
              </li>
            ))}
          </ul>
        </section>
      )}

      {listed.length ? (
        <ul className="space-y-3">
          {listed.map((e) => (
            <li key={e.id}>
              <Link href={`/app/experts/${e.id}`} className="block rounded-3xl border border-line p-4 transition hover:border-ink active:scale-[0.99]">
                {e.id === coach && <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-2">Your coach</p>}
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
