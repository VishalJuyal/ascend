"use client";

import { Star } from "@phosphor-icons/react";
import { useState, useTransition } from "react";
import { rateCall } from "../actions";

export function RateCall({ id, name }: { id: string; name: string }) {
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  if (done) return <p role="status" className="rounded-2xl bg-mist px-4 py-3 text-sm">Thanks. Ratings help the best experts earn more.</p>;
  return (
    <div className="rounded-3xl border border-line p-4">
      <p className="text-sm font-semibold">How was your call with {name}?</p>
      <div className="mt-2 flex gap-1" role="group" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} aria-label={`${n} star${n > 1 ? "s" : ""}`} disabled={pending} onClick={() => start(async () => { await rateCall(id, n); setDone(true); })}
            className="grid size-10 place-items-center rounded-full hover:bg-mist active:scale-90 disabled:opacity-50">
            <Star size={24} />
          </button>
        ))}
      </div>
    </div>
  );
}
