"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import type { Region } from "./money";

const LABELS: Record<Region, string> = { global: "Global · USD", india: "India · INR" };

const noop = () => () => {};
// A phone set to India time sees rupees first (the page is static, so the browser's time zone is the hint).
const local = (): Region => (/^Asia\/(Kolkata|Calcutta)$/.test(Intl.DateTimeFormat().resolvedOptions().timeZone) ? "india" : "global");

// Both price grids are rendered on the server; this only picks which one to show.
export function RegionSwitch(grids: Record<Region, ReactNode>) {
  const guess = useSyncExternalStore(noop, local, () => "global" as Region);
  const [picked, setRegion] = useState<Region | null>(null);
  const region = picked ?? guess;
  return (
    <>
      <fieldset className="inline-flex rounded-full bg-mist p-1">
        <legend className="sr-only">Show prices for</legend>
        {(Object.keys(LABELS) as Region[]).map((r) => (
          <label
            key={r}
            className="cursor-pointer rounded-full px-4 py-2 text-sm font-semibold text-ink-2 transition-colors has-checked:bg-ink has-checked:text-paper has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
          >
            <input type="radio" name="region" value={r} checked={region === r} onChange={() => setRegion(r)} className="sr-only" />
            {LABELS[r]}
          </label>
        ))}
      </fieldset>
      {grids[region]}
    </>
  );
}
