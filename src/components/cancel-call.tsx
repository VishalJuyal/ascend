"use client";

import { useState, useTransition } from "react";
import { cancelCall } from "@/app/app/calls";

// Both sides use it: members on the Experts tab, experts on their Calls tab. `note` says what happens next.
export function CancelCall({ id, note }: { id: string; note: string }) {
  const [sure, setSure] = useState(false);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  if (!sure) return <button onClick={() => setSure(true)} className="mt-3 text-sm text-ink-2 underline hover:text-ink">Cancel call</button>;
  return (
    <div className="mt-3 rounded-2xl bg-mist p-3 text-sm" role="group" aria-label="Cancel this call?">
      <p>{note}</p>
      <div className="mt-2 flex gap-5">
        <button disabled={pending} onClick={() => start(async () => setError((await cancelCall(id)).error ?? ""))} className="font-semibold text-alert disabled:opacity-50">
          {pending ? "Cancelling…" : "Yes, cancel it"}
        </button>
        <button disabled={pending} onClick={() => setSure(false)} className="disabled:opacity-50">Keep it</button>
      </div>
      {error && <p role="alert" className="mt-2 text-alert">{error}</p>}
    </div>
  );
}
