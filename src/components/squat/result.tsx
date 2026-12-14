"use client";

import { ArrowCounterClockwise, ArrowRight } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { CountUp } from "@/components/count-up";
import { Button, ButtonLink, Logo } from "@/components/ui";
import type { Stat, SquatResult } from "@/lib/squat";

const headline = (r: SquatResult) =>
  !r.reps ? "No full reps this time" : r.score >= 85 ? "Strong set" : r.score >= 65 ? "Good work" : "A solid start";

export function Result({ result, onAgain, inApp }: { result: SquatResult; onAgain: () => void; inApp?: boolean }) {
  const [revealed, setRevealed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    const id = setTimeout(() => setRevealed(true), 300); // count up once the screen has settled
    return () => clearTimeout(id);
  }, []);

  const stats: [string, Stat][] = [["Depth", result.depth], ["Knees", result.knees], ["Torso", result.torso]];
  return (
    <div className="mx-auto w-full max-w-md flex-1">
      <Logo />
      <p className="mt-8 text-sm text-ink-3">Your squat check</p>
      <h1 ref={heading} tabIndex={-1} className="mt-1 text-[32px] leading-tight outline-none">
        {headline(result)}
      </h1>

      <section aria-label="Summary" className="mt-6 rounded-3xl bg-ink p-6 text-paper">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-sm text-paper/60">Live score</p>
            <p className="mt-1 flex items-baseline gap-1.5">
              <span className="text-7xl font-extrabold leading-none tracking-tight text-volt tnum [font-stretch:112.5%]">
                {result.reps ? <CountUp value={revealed ? result.score : 0} /> : "–"}
              </span>
              <span className="text-paper/60">/ 100</span>
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-paper/60">Reps</p>
            <p className="mt-1 text-5xl font-extrabold leading-none tracking-tight tnum [font-stretch:112.5%]">{result.reps}</p>
          </div>
        </div>
        <p className="mt-5 border-t border-paper/10 pt-4 text-sm text-paper/70 tnum">
          {result.seconds} seconds
          {result.reps > 0 && ` · ${result.tempo.verdict.toLowerCase()} pace`}
          {result.shortReps > 0 && ` · ${result.shortReps} too shallow to count`}
        </p>
      </section>
      {/* The live test and an uploaded video measure differently, so their scores aren't the same number. */}
      <p className="mt-3 text-sm text-ink-2">
        The live test scores depth, knees and back as you move. An uploaded video gets the full check of every rep, so its form score can differ.
      </p>

      {result.reps > 0 && (
        <dl className="mt-4 divide-y divide-line rounded-3xl border border-line">
          {stats.map(([label, s]) => (
            <div key={label} className="p-4">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="font-semibold">{label}</dt>
                <dd className="text-sm font-medium">{s.verdict}</dd>
              </div>
              <dd aria-hidden="true" className="mt-2.5 h-2 overflow-hidden rounded-full bg-mist">
                <div
                  className="h-full rounded-full bg-volt transition-[width] duration-700 ease-out"
                  style={{ width: `${revealed ? (s.score ?? 0) * 100 : 0}%` }}
                />
              </dd>
              <dd className="mt-2 text-sm text-ink-2">{s.detail}</dd>
            </div>
          ))}
        </dl>
      )}

      <h2 className="mt-9 text-xl">{result.reps ? "Coach notes" : "Try this"}</h2>
      <ol className="mt-3 space-y-2.5">
        {result.tips.map((tip, i) => (
          <li key={tip} className="flex gap-3 rounded-2xl bg-mist p-4 text-[15px] leading-snug">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-paper text-xs font-semibold tnum">{i + 1}</span>
            {tip}
          </li>
        ))}
      </ol>

      <div className="mt-8 grid gap-3 sm:grid-cols-[auto_1fr]">
        <Button size="lg" variant="ghost" onClick={onAgain}>
          <ArrowCounterClockwise size={18} weight="bold" aria-hidden="true" /> Try again
        </Button>
        <ButtonLink href={inApp ? "/app/train" : "/start"} size="lg">
          {inApp ? "Back to training" : "Get your meal plan"} <ArrowRight size={18} weight="bold" aria-hidden="true" />
        </ButtonLink>
      </div>
      <p className="mt-6 text-center text-xs text-ink-3">AI estimate, not medical advice. Stop if anything hurts.</p>
    </div>
  );
}
