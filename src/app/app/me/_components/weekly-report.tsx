"use client";

import { EnvelopeSimple } from "@phosphor-icons/react";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { sendWeeklyNow, setWeeklyEmail } from "../actions";

// The weekly report email: on or off, and one now to see what it looks like.
export function WeeklyReport({ on, email }: { on: boolean; email: string }) {
  const [busy, start] = useTransition();
  const [note, setNote] = useState("");
  const run = (action: () => Promise<string>) => start(async () => setNote(await action()));
  return (
    <section className="rounded-3xl border border-line p-5" aria-live="polite">
      <div className="flex items-start gap-3">
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${on ? "bg-volt" : "bg-mist"}`}>
          <EnvelopeSimple size={22} weight={on ? "fill" : "regular"} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-base [font-stretch:100%]">{on ? "Weekly report is on" : "Get a weekly report"}</h2>
          <p className="mt-0.5 text-sm text-ink-2">
            Every Sunday evening, by email{on && <> to <span className="break-all">{email}</span></>}: your week in numbers, what to try next and your grocery list.
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {on ? (
          <>
            <Button variant="ghost" onClick={() => run(sendWeeklyNow)} disabled={busy}>{busy ? "Sending…" : "Send me this week's now"}</Button>
            <button onClick={() => run(() => setWeeklyEmail(false))} disabled={busy} aria-label="Turn off weekly report" className="text-sm text-ink-2 hover:text-ink">Turn off</button>
          </>
        ) : (
          <Button onClick={() => run(() => setWeeklyEmail(true))} disabled={busy}>{busy ? "Turning on…" : "Turn on weekly report"}</Button>
        )}
      </div>
      {note && <p className="mt-3 text-sm text-ink-2">{note}</p>}
    </section>
  );
}
