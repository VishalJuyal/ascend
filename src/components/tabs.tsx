"use client";

import { type KeyboardEvent, type ReactNode, useId, useState } from "react";

// Every panel is rendered on the server; the tabs only switch which one shows, so a switch costs no request.
type Props = { label: string; tabs: { label: string; content: ReactNode }[]; initial?: number; className?: string };
export function Tabs({ label, tabs, initial = 0, className = "" }: Props) {
  const [on, setOn] = useState(initial);
  const id = useId();
  const keys = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const next = (on + step + tabs.length) % tabs.length;
    setOn(next);
    document.getElementById(`${id}-tab-${next}`)?.focus();
  };
  return (
    <div className={className}>
      <div role="tablist" aria-label={label} onKeyDown={keys} className="grid auto-cols-fr grid-flow-col gap-1 rounded-full bg-mist p-1">
        {tabs.map((t, i) => (
          <button key={t.label} id={`${id}-tab-${i}`} type="button" role="tab" aria-selected={i === on} aria-controls={`${id}-panel-${i}`}
            tabIndex={i === on ? 0 : -1} onClick={() => setOn(i)}
            className={`h-10 rounded-full text-sm font-semibold transition active:scale-95 ${i === on ? "bg-ink text-paper" : "text-ink-2 hover:text-ink"}`}>
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div key={t.label} id={`${id}-panel-${i}`} role="tabpanel" aria-labelledby={`${id}-tab-${i}`} hidden={i !== on} className="mt-5">
          {t.content}
        </div>
      ))}
    </div>
  );
}
