"use client";

import { useState } from "react";
import { DoneMark } from "@/components/done-mark";
import { Button, ButtonLink } from "@/components/ui";
import { bookCall } from "../actions";

export function BookSlots({ expertId, slots, timezone, canBook }: { expertId: string; slots: string[]; timezone: string; canBook: boolean }) {
  const [pick, setPick] = useState<string | null>(null);
  const [state, setState] = useState<{ busy?: boolean; error?: string; booked?: boolean }>({});
  const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { timeZone: timezone, weekday: "long", day: "numeric", month: "short" });
  const time = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { timeZone: timezone, hour: "numeric", minute: "2-digit" });
  const byDay = Object.entries(slots.reduce<Record<string, string[]>>((m, s) => ((m[day(s)] ??= []).push(s), m), {}));

  if (state.booked && pick) {
    return (
      <section className="animate-rise rounded-3xl bg-volt/15 p-5 text-center" role="status">
        <DoneMark size={52} className="mx-auto" />
        <h2 className="mt-3 text-xl">Booked for {day(pick)}, {time(pick)}</h2>
        <p className="mt-1 text-sm text-ink-2">The video link is on the Experts tab. Bring one question you most want answered.</p>
        <ButtonLink href="/app/experts" variant="ink" className="mt-4">Done</ButtonLink>
      </section>
    );
  }
  return (
    <section>
      <h2 className="text-lg">Book a 30-minute call</h2>
      {!slots.length && <p className="mt-2 text-sm text-ink-2">No open slots in the next 7 days. Check back soon.</p>}
      <div className="mt-3 space-y-4">
        {byDay.map(([d, list]) => (
          <div key={d}>
            <p className="text-sm font-medium text-ink-2">{d}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {list.map((s) => (
                <button key={s} onClick={() => setPick(s)} aria-pressed={pick === s}
                  className={`h-10 rounded-full border px-4 text-sm tnum transition active:scale-95 ${pick === s ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}>
                  {time(s)}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      {state.error && <p role="alert" className="mt-4 text-sm text-alert">{state.error}</p>}
      <div className="mt-5">
        {canBook ? (
          <Button size="lg" className="w-full" disabled={!pick || state.busy} onClick={async () => {
            setState({ busy: true });
            const r = await bookCall(expertId, pick!);
            setState(r.error ? { error: r.error } : { booked: true });
          }}>
            {state.busy ? "Booking…" : pick ? `Book ${day(pick).split(",")[0]}, ${time(pick)}` : "Pick a time"}
          </Button>
        ) : (
          <ButtonLink href="/app/upgrade" size="lg" className="w-full">Calls come with the Coach plan</ButtonLink>
        )}
      </div>
    </section>
  );
}
