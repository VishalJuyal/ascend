import { ArrowRight, CalendarBlank } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { CancelCall } from "@/components/cancel-call";
import { Reminders } from "@/components/reminders";
import { ButtonLink } from "@/components/ui";
import { expertData } from "@/lib/app-data";
import { callTime, hasHours, openSlots, PAYOUT, tier } from "@/lib/experts";
import { DIET_LABEL, GOAL_LABEL, type Profile } from "@/lib/profile";
import { admin } from "@/lib/supabase/server";
import { PlanSwitch } from "../_components/plan-switch";
import { CloseCall } from "../_components/close-call";
import { Stat } from "../_components/stat";

export const metadata: Metadata = { title: "Calls" };

type Member = Pick<Profile, "id" | "name" | "goal" | "diet" | "allergies" | "age" | "weight_kg">;

const about = (m: Member) =>
  [GOAL_LABEL[m.goal], DIET_LABEL[m.diet], m.allergies.length ? `no ${m.allergies.join(", ").replaceAll("_", " ")}` : "", `${m.age} y`, `${Number(m.weight_kg)} kg`]
    .filter(Boolean).join(" · ");

const started = (iso: string) => Date.parse(iso) <= Date.now();

export default async function CallsPage() {
  const { supabase, expert, hasPlan } = await expertData();
  const [b, p] = await Promise.all([
    supabase.from("bookings").select("id, user_id, starts_at, meet_url, status").eq("expert_id", expert.id).in("status", ["booked", "expert_cancelled"]).order("starts_at"),
    supabase.from("payouts").select("amount_usd, amount_inr").eq("expert_id", expert.id).is("paid_at", null),
  ]);
  if (b.error || p.error) throw new Error((b.error ?? p.error)!.message);
  const calls = b.data.filter((c) => c.status === "booked");
  // Member profiles are private: an expert sees what helps the call, only for people who booked them.
  const ids = [...new Set(calls.map((c) => c.user_id))];
  const { data: members } = ids.length ? await admin().from("profiles").select("id, name, goal, diet, allergies, age, weight_kg").in("id", ids) : { data: [] };
  const member = (id: string) => (members as Member[] | null)?.find((m) => m.id === id);
  const first = (id: string) => member(id)?.name?.split(" ")[0] ?? "Ascend member";

  const toClose = calls.filter((c) => started(c.starts_at));
  const upcoming = calls.filter((c) => !started(c.starts_at));
  const open = openSlots(expert.availability, expert.timezone, b.data.map((c) => c.starts_at)).length; // times you cancelled stay taken
  const usd = p.data.reduce((a, x) => a + Number(x.amount_usd), 0);
  const inr = p.data.reduce((a, x) => a + x.amount_inr, 0);
  const t = tier(expert);
  const card = (c: (typeof calls)[number], action: ReactNode) => {
    const m = member(c.user_id);
    return (
      <li key={c.id} className="rounded-2xl border border-line p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-semibold">{first(c.user_id)}</p>
            <p className="text-sm text-ink-2 tnum">{callTime(c.starts_at, expert.timezone)}</p>
          </div>
          <a href={c.meet_url} target="_blank" rel="noreferrer" className="shrink-0 rounded-full bg-ink px-4 py-2 text-sm font-semibold text-paper">Join call</a>
        </div>
        {m && <p className="mt-2 text-sm text-ink-2">{about(m)}</p>}
        {action}
      </li>
    );
  };

  return (
    <div className="stagger space-y-5">
      {hasPlan && <PlanSwitch />}
      <header>
        <h1 className="text-[30px] leading-tight">Hi {expert.name.split(" ")[0]}</h1>
        <p className="mt-1 text-ink-2">{upcoming.length ? `${upcoming.length} ${upcoming.length === 1 ? "call" : "calls"} coming up.` : "No calls booked yet."}</p>
      </header>

      {!hasHours(expert.availability) ? (
        <Link href="/app/expert/profile" className="block rounded-3xl bg-volt p-5 transition active:scale-[0.99]">
          <h2 className="text-lg">Go live: add your hours</h2>
          <p className="mt-1 text-sm">Members can book you once your profile has a short bio and the hours you take calls.</p>
          <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold">Set up my profile <ArrowRight size={16} /></span>
        </Link>
      ) : open > 0 ? (
        <Link href="/app/expert/grow" className="flex items-center justify-between gap-4 rounded-3xl bg-ink p-5 text-paper transition active:scale-[0.99]">
          <span><strong className="tnum">{open} open {open === 1 ? "slot" : "slots"}</strong> in the next 7 days. Share your page to fill them.</span>
          <ArrowRight size={20} className="shrink-0" />
        </Link>
      ) : null}

      <dl className="grid grid-cols-3 gap-2">
        <Stat label="To be paid" value={`$${usd.toLocaleString("en-US", { maximumFractionDigits: 2 })}`} sub={`₹${inr.toLocaleString("en-IN")}`} />
        <Stat label="Calls done" value={expert.calls_done} sub={`${PAYOUT[t].label} tier`} />
        <Stat label="Rating" value={expert.rating_count ? (expert.rating_sum / expert.rating_count).toFixed(1) : "New"} sub={expert.rating_count ? `${expert.rating_count} ${expert.rating_count === 1 ? "rating" : "ratings"}` : "No ratings yet"} />
      </dl>

      {toClose.length > 0 && (
        <section>
          <h2 className="text-lg">Started</h2>
          <p className="text-sm text-ink-2">Join if it&apos;s on now. Afterwards, mark it done to get paid.</p>
          <ul className="mt-3 space-y-2">{toClose.map((c) => card(c, <CloseCall id={c.id} />))}</ul>
        </section>
      )}

      <section>
        <h2 className="text-lg">Coming up</h2>
        {upcoming.length ? (
          <ul className="mt-3 space-y-2">
            {upcoming.map((c) => card(c, <CancelCall id={c.id} note={`We'll tell ${first(c.user_id)} and give them the call back.`} />))}
          </ul>
        ) : (
          <div className="mt-3 rounded-3xl border border-dashed border-line p-6 text-center">
            <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-mist"><CalendarBlank size={26} /></span>
            <p className="mt-3 text-sm text-ink-2">Members book your open hours up to 7 days ahead. Share your page to get your first calls.</p>
            <ButtonLink href="/app/expert/grow" className="mt-4">Share my page</ButtonLink>
          </div>
        )}
      </section>

      <Reminders kind="calls" />
    </div>
  );
}
