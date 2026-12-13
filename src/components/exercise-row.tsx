"use client";

import { Play, X } from "@phosphor-icons/react";
import { useState } from "react";
import type { WorkoutItem } from "@/lib/workouts";

// The YouTube player loads only after a tap (from youtube-nocookie.com); until then it's a thumbnail.
export function ExerciseRow({ item }: { item: WorkoutItem }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="rounded-3xl border border-line p-3">
      <div className="flex items-center gap-3">
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`${open ? "Close" : "Play"} video: how to do ${item.name}`}
          className="relative aspect-video w-28 shrink-0 overflow-hidden rounded-2xl bg-mist bg-cover bg-center transition active:scale-95"
          style={{ backgroundImage: `url(https://i.ytimg.com/vi/${item.video}/mqdefault.jpg)` }}>
          <span className="absolute inset-0 grid place-items-center bg-ink/25">
            {open ? <X size={24} weight="bold" className="text-paper" /> : <Play size={26} weight="fill" className="text-paper drop-shadow" />}
          </span>
        </button>
        <div className="min-w-0">
          <h3 className="text-[16px] font-semibold leading-snug">{item.name}</h3>
          <p className="mt-0.5 text-xs text-ink-3">{item.muscles.join(" · ")}</p>
          <p className="mt-0.5 text-sm text-ink-2 tnum">{item.dose}</p>
        </div>
      </div>
      {open && (
        <iframe src={`https://www.youtube-nocookie.com/embed/${item.video}?autoplay=1&rel=0&playsinline=1`} title={`How to do ${item.name}`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen className="mt-3 aspect-video w-full rounded-2xl bg-ink" />
      )}
    </li>
  );
}
