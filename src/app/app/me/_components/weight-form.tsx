"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { logWeight } from "../actions";

// One weigh-in a day: logging again the same day replaces it.
export function WeightForm({ last }: { last?: number }) {
  const [state, action, pending] = useActionState(logWeight, { error: "", ok: false });
  return (
    <form action={action} className="mt-4">
      <div className="flex items-end gap-2">
        <label className="min-w-0 flex-1">
          <span className="text-sm font-medium text-ink-2">Today&apos;s weight</span>
          <span className="mt-1.5 flex h-12 items-center rounded-xl border border-line bg-paper px-3.5 focus-within:border-ink">
            <input name="kg" type="number" inputMode="decimal" step="0.1" min="35" max="250" required defaultValue={last}
              className="w-full min-w-0 bg-transparent tnum outline-none" />
            <span className="text-sm text-ink-2">kg</span>
          </span>
        </label>
        <Button type="submit" variant="ink" disabled={pending} className="h-12">{pending ? "Saving…" : "Log"}</Button>
      </div>
      <p role="status" className={`mt-2 min-h-5 text-sm ${state.error ? "text-alert" : "text-ink-2"}`}>{state.error || (state.ok && !pending ? "Logged" : "")}</p>
    </form>
  );
}
