"use client";

import { ArrowRight, Check, UploadSimple, Warning } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import type { FormVerdict } from "@/app/app/train/actions";
import { CountUp } from "@/components/count-up";
import { ButtonLink, Logo } from "@/components/ui";
import { UploadButton } from "./intro";

/** The AI coach's verdict on an uploaded set, with what the phone measured. reps: null for a hold or carry. */
export type FormDone = FormVerdict & { name: string; reps: number | null; seconds: number; frames: number };

export function FormResult({ result: r, onAgain }: { result: FormDone; onAgain: (file: File) => void }) {
  const [revealed, setRevealed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    const id = setTimeout(() => setRevealed(true), 300); // count up once the screen has settled
    return () => clearTimeout(id);
  }, []);
  return (
    <div className="mx-auto w-full max-w-md flex-1">
      <Logo />
      <p className="mt-8 text-sm text-ink-3">Form check · {r.name}</p>
      <h1 ref={heading} tabIndex={-1} className="mt-1 text-[32px] leading-tight outline-none">
        {r.headline || (r.visible ? "Your set, checked" : "We couldn't see it clearly")}
      </h1>

      <section aria-label="Summary" className="mt-6 rounded-3xl bg-ink p-6 text-paper">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm text-paper/60">Form score</p>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className="text-7xl font-extrabold leading-none tracking-tight text-volt tnum [font-stretch:112.5%]">
                {r.visible ? <CountUp value={revealed ? r.score : 0} /> : "–"}
              </span>
              <span className="text-paper/60">/ 100</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-paper/60">{r.reps == null ? "Seconds" : "Reps"}</p>
            <p className="mt-1 text-5xl font-extrabold leading-none tracking-tight tnum [font-stretch:112.5%]">{r.reps ?? r.seconds}</p>
          </div>
        </div>
        <p className="mt-5 border-t border-paper/10 pt-4 text-sm text-paper/70 tnum">
          {r.seconds} seconds · {r.frames} still frames checked by AI
        </p>
      </section>

      {r.good.length > 0 && (
        <>
          <h2 className="mt-9 text-xl">What you do well</h2>
          <ul className="mt-3 space-y-2.5">
            {r.good.map((g) => (
              <li key={g} className="flex gap-3 rounded-2xl bg-mist p-4 text-[15px] leading-snug">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-volt"><Check size={14} weight="bold" aria-hidden="true" /></span>
                {g}
              </li>
            ))}
          </ul>
        </>
      )}
      {r.fixes.length > 0 && (
        <>
          <h2 className="mt-9 text-xl">{r.visible ? "What to fix" : "How to film it"}</h2>
          <ol className="mt-3 space-y-2.5">
            {r.fixes.map((tip, i) => (
              <li key={tip} className="flex gap-3 rounded-2xl bg-mist p-4 text-[15px] leading-snug">
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-paper text-xs font-semibold tnum">{i + 1}</span>
                {tip}
              </li>
            ))}
          </ol>
        </>
      )}
      {r.safety && (
        <p role="note" className="mt-4 flex gap-3 rounded-2xl border border-alert/40 p-4 text-[15px] leading-snug">
          <Warning size={22} className="shrink-0 text-alert" aria-hidden="true" />
          {r.safety}
        </p>
      )}

      <div className="mt-8 grid gap-3">
        <UploadButton size="lg" variant="ghost" onUpload={onAgain}>
          <UploadSimple size={18} weight="bold" aria-hidden="true" /> Check another set
        </UploadButton>
        <ButtonLink href="/app/train" size="lg">
          Back to training <ArrowRight size={18} weight="bold" aria-hidden="true" />
        </ButtonLink>
      </div>
      <p className="mt-6 text-center text-xs text-ink-3">AI estimate from a few still frames, not medical advice. Stop if anything hurts.</p>
    </div>
  );
}
