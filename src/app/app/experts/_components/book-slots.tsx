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
  // One day's times at a time: a whole week of half hours is over a hundred buttons.
  const [shown, setShown] = useState(0);
  const [d, list] = byDay[Math.min(shown, byDay.length - 1)] ?? ["", []];

  if (state.booked && pick) {
    return (
      <section className="animate-rise rounded-3xl bg-volt/15 p-5 text-center" role="status">
        <DoneMark size={52} className="mx-auto" />
        <h2 className="mt-3 text-xl">Booked for {day(pick)}, {time(pick)}</h2>
        <p className="mt-1 text-sm text-ink-2">{timezone.replaceAll("_", " ")} time. The video link is on the Experts tab. Bring one question you most want answered.</p>
        <ButtonLink href="/app/experts" variant="ink" className="mt-4">Done</ButtonLink>
      </section>
    );
  }
  return (
    <section>
      <h2 className="text-lg">Book a 30-minute call</h2>
      {!slots.length && <p className="mt-2 text-sm text-ink-2">No open slots in the next 7 days. Check back soon.</p>}
      {slots.length > 0 && <p className="mt-1 text-sm text-ink-2">Times in your time zone, {timezone.replaceAll("_", " ")}.</p>}
      <div className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] pointer-fine:pb-2 pointer-fine:[scrollbar-width:thin]" role="tablist" aria-label="Day">
        {byDay.map(([day, times], i) => (
          <button key={day} role="tab" aria-selected={day === d} onClick={() => setShown(i)}
            className={`shrink-0 rounded-2xl px-3.5 py-2 text-left text-sm transition active:scale-95 ${day === d ? "bg-ink text-paper" : "bg-mist hover:bg-line"}`}>
            <span className="block font-semibold">{new Date(times[0]).toLocaleDateString("en-US", { timeZone: timezone, weekday: "short", day: "numeric", month: "short" })}</span>
            <span className={`block text-xs ${day === d ? "text-paper/70" : "text-ink-2"}`}>{times.length} open</span>
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="tabpanel" aria-label={d}>
        {list.map((s) => (
          <button key={s} onClick={() => setPick(s)} aria-pressed={pick === s}
            className={`h-10 rounded-full border px-4 text-sm tnum transition active:scale-95 ${pick === s ? "border-ink bg-ink text-paper" : "border-line hover:border-ink"}`}>
            {time(s)}
          </button>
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
