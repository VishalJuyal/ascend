import { CheckCircle } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui";
import { expertData } from "@/lib/app-data";
import { hasHours, openSlots, PAYOUT, rating, tier } from "@/lib/experts";
import { site } from "@/lib/site";
import { admin } from "@/lib/supabase/server";
import { PlanSwitch } from "../_components/plan-switch";
import { ShareLink } from "../_components/share-link";
import { Stat } from "../_components/stat";

export const metadata: Metadata = { title: "Grow" };

// What the next pay tier asks for; tier() in lib/experts is the source of truth.
const NEXT = { new: { tier: "rising", calls: 20, rating: 4.3 }, rising: { tier: "top", calls: 100, rating: 4.7 } } as const;

const TIPS = [
  "Put your page link in your Instagram, YouTube and WhatsApp bio.",
  "Answer one common question in a short video, then invite people to a 30-minute call through your page.",
  "Open evening and weekend hours: that's when most people are free to talk.",
];

export default async function GrowPage() {
  const { supabase, expert, hasPlan } = await expertData();
  const [taken, joined, referrals, origin] = await Promise.all([
    supabase.from("bookings").select("starts_at").eq("expert_id", expert.id).neq("status", "cancelled").gte("starts_at", new Date().toISOString()),
    // Profiles are private, so the server counts who signed up through this expert's page.
    admin().from("profiles").select("id", { count: "exact", head: true }).eq("referred_by", expert.id),
    supabase.from("payouts").select("amount_usd").eq("expert_id", expert.id).eq("tier", "referral"),
    site(),
  ]);
  const live = hasHours(expert.availability);
  const open = openSlots(expert.availability, expert.timezone, (taken.data ?? []).map((b) => b.starts_at)).length;
  const paying = referrals.data ?? [];
  const earned = paying.reduce((a, x) => a + Number(x.amount_usd), 0);
  const t = tier(expert);
  const next = t === "new" || t === "rising" ? NEXT[t] : null;

  return (
    <div className="stagger space-y-5">
      {hasPlan && <PlanSwitch />}
      <header>
        <h1 className="text-[30px] leading-tight">Grow</h1>
        <p className="mt-1 text-ink-2">The more people you talk to, the more you earn. Everyone who joins through your page is your member.</p>
      </header>

      <section className="rounded-3xl border border-line p-5">
        <h2 className="text-lg">Your page</h2>
        <p className="mt-1 text-sm text-ink-2">People see your profile, get 7 days free instead of 3, and can book calls with you on Coach.</p>
        {!live && <p className="mt-3 rounded-2xl bg-volt/30 px-3 py-2 text-sm">Add your hours in Profile first, so people who open it can book you.</p>}
        {!expert.handle && <p className="mt-3 text-sm text-ink-2">Want a shorter link, like /c/yourname? Add it in Profile.</p>}
        <ShareLink url={expert.handle ? `${origin}/c/${expert.handle}` : `${origin}/experts/${expert.id}`}
          text="Get 7 days free on Ascend with my link: an AI meal plan and workouts built for your goal." />
      </section>

      <dl className="grid grid-cols-3 gap-2">
        <Stat label="Joined with your link" value={joined.count ?? 0} />
        <Stat label="Became paying" value={paying.length} />
        <Stat label="Your 20%" value={`$${earned.toLocaleString("en-US", { maximumFractionDigits: 2 })}`} sub="of first months" />
      </dl>

      <section className="rounded-3xl bg-mist p-5">
        <h2 className="text-lg">{!live ? "No hours yet" : open ? `${open} open ${open === 1 ? "slot" : "slots"} this week` : "Your next 7 days are full"}</h2>
        <p className="mt-1 text-sm text-ink-2">
          {!live ? "Members can't book you until you add the hours you take calls." : open ? "Each one is a 30-minute call someone can book in the next 7 days." : "Add more hours so more people can book you."}
        </p>
        <ButtonLink href="/app/expert/profile" variant="ink" className="mt-4">{live ? "Edit my hours" : "Add my hours"}</ButtonLink>
      </section>

      <section className="rounded-3xl border border-line p-5">
        <h2 className="text-lg tnum">You earn ${PAYOUT[t].usd} / ₹{PAYOUT[t].inr} a call</h2>
        {next ? (
          <>
            <p className="mt-1 text-sm text-ink-2">
              {PAYOUT[next.tier].label} pays ${PAYOUT[next.tier].usd} / ₹{PAYOUT[next.tier].inr}: {next.calls} calls and a {next.rating}+ tier rating.
            </p>
            <div className="mt-4 h-2 overflow-hidden rounded-full bg-mist" role="progressbar" aria-label={`Calls toward ${PAYOUT[next.tier].label}`}
              aria-valuemin={0} aria-valuemax={next.calls} aria-valuenow={Math.min(expert.calls_done, next.calls)}>
              <div className="h-full animate-fill rounded-full bg-volt" style={{ width: `${Math.min(100, (expert.calls_done / next.calls) * 100)}%` }} />
            </div>
            <p className="mt-2 text-sm tnum">{expert.calls_done} of {next.calls} calls · tier rating {rating(expert).toFixed(1)}, needs {next.rating}</p>
            <p className="mt-1 text-xs text-ink-3">The tier rating starts at 4.0 and moves to your own average as reviews come in, so a few can&apos;t swing it.</p>
          </>
        ) : (
          <p className="mt-1 text-sm text-ink-2">{t === "doctor" ? "Doctors earn the doctor rate from their first call." : "You're in the top tier. Keep your rating at 4.7 or above to stay here."}</p>
        )}
      </section>

      <section>
        <h2 className="text-lg">Fill your calendar</h2>
        <ul className="mt-3 space-y-2">
          {TIPS.map((tip) => (
            <li key={tip} className="flex gap-3 rounded-2xl border border-line p-4 text-[15px]">
              <CheckCircle size={22} weight="fill" className="shrink-0" />
              {tip}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
