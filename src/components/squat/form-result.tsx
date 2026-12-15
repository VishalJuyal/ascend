"use client";

import { ArrowRight, Check, Play, Star, UploadSimple, Warning } from "@phosphor-icons/react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { FormVerdict } from "@/app/app/train/actions";
import { ExerciseRow } from "@/app/app/train/_components/exercise-row";
import { CountUp } from "@/components/count-up";
import { ButtonLink, Logo } from "@/components/ui";
import { clock, nearestAt, PARTS, type SetReport, type TrackFrame } from "@/lib/form";
import type { Bounds, Point } from "@/lib/squat";
import type { WorkoutItem } from "@/lib/workouts";
import { drawPose } from "./draw";
import { UploadButton } from "./intro";
import { Replay, type Mark, type ReplayHandle } from "./replay";

/** A small picture from the set: when (ms), the JPEG, and the part of the frame it shows (around the person). */
export type Still = { t: number; url: string; box: Bounds };
/** A still the AI coach looked at, with what it was told about it. */
export type Shot = Still & { label: string };
/** A checked set: the AI coach's verdict, what the phone measured, and what it takes to play the set back. exercise:
 * with the video of it done right. reps: null for a hold or carry. shots: the stills the coach saw, in order. */
export type FormDone = FormVerdict & {
  exercise: WorkoutItem; reps: number | null; seconds: number; report: SetReport; clip: Blob | null; track: TrackFrame[]; stills: Still[]; shots: Shot[];
};

// when: for a past check opened from Train's history, like "Today, 4:27 pm".
export function FormResult({ result: r, onAgain, when }: { result: FormDone; onAgain: (file: File) => void; when?: string }) {
  const [revealed, setRevealed] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const replay = useRef<ReplayHandle>(null);
  useEffect(() => {
    heading.current?.focus();
    const id = setTimeout(() => setRevealed(true), 300); // count up once the screen has settled
    return () => clearTimeout(id);
  }, []);
  // What the phone measured, and what the coach saw in a still that the phone can't measure, in time order.
  const marks = useMemo<Mark[]>(() => {
    const repAt = (t: number) => r.report.reps.find((x) => t >= x.start - 250 && t <= x.end + 250)?.n ?? 0;
    return [
      ...r.report.moments.map((m) => ({ ...m, coach: false })),
      ...r.extra.flatMap((x) => {
        const shot = r.shots[x.frame - 1];
        const part = x.part[0].toUpperCase() + x.part.slice(1);
        return shot ? [{ t: shot.t, rep: repAt(shot.t), label: part, fix: x.text, detail: "", joints: PARTS[x.part], coach: true }] : [];
      }),
    ].sort((a, b) => a.t - b.t);
  }, [r]);
  const best = r.report.best == null ? null : r.report.reps[r.report.best];
  const fine = r.report.notes.find((n) => n.startsWith("Measured and fine:"));

  return (
    <div className="mx-auto w-full max-w-md flex-1">
      <Logo />
      <p className="mt-8 text-sm text-ink-3">Form check · {r.exercise.name}{when && ` · ${when}`}</p>
      <h1 ref={heading} tabIndex={-1} className="mt-1 text-[32px] leading-tight outline-none">
        {r.headline || (r.visible ? "Your set, checked" : "We couldn't see it clearly")}
      </h1>

      {r.clip && <Replay ref={replay} clip={r.clip} track={r.track} reps={r.visible ? r.report.reps : []} marks={r.visible ? marks : []} best={r.visible ? best : null} bestClean={r.report.bestClean} />}

      <section aria-label="Summary" className="mt-4 rounded-3xl bg-ink p-6 text-paper">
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
            <p className="mt-1 text-5xl font-extrabold leading-none tracking-tight tnum [font-stretch:112.5%]">{r.visible ? (r.reps ?? r.seconds) : "–"}</p>
          </div>
        </div>
        <p className="mt-5 border-t border-paper/10 pt-4 text-sm text-paper/70 tnum">
          {r.seconds} {r.seconds === 1 ? "second" : "seconds"} · every frame measured{r.shots.length ? ` · ${r.shots.length} still frames checked by AI` : ""}
        </p>
      </section>

      {r.visible && (marks.length > 0 ? (
        <>
          <h2 id="moments" className="mt-9 text-xl">Moments to fix</h2>
          <ul aria-labelledby="moments" className="mt-3 space-y-3">
            {marks.map((m) => {
              // A past check opened on another phone has no stills: they stay on the phone that filmed it.
              const still = r.stills.length ? r.stills[nearestAt(r.stills, m.t)] : null;
              const pose = still && r.track.length ? r.track[nearestAt(r.track, still.t)] : null;
              return (
                <li key={`${m.t}-${m.label}`} className="flex gap-4 rounded-3xl border border-line p-3">
                  {still && <StillPose still={still} lm={pose && Math.abs(pose.t - still.t) < 200 ? pose.image : null} joints={m.joints} />}
                  <div className="min-w-0 flex-1 py-1">
                    <p className="text-xs font-semibold text-ink-3 tnum">
                      {clock(m.t)}{m.rep ? ` · Rep ${m.rep}` : m.rep === null ? " · Half rep" : ""}{m.coach ? " · Your AI coach saw" : ""}
                    </p>
                    <h3 className="mt-1 flex items-center gap-2 text-[16px] font-semibold leading-snug">
                      <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-alert" />
                      {m.label}
                    </h3>
                    {m.detail && <p className="mt-0.5 text-sm text-ink-2">Measured: {m.detail}.</p>}
                    <p className="mt-2 text-[15px] leading-snug">{m.fix}</p>
                    {r.clip && (
                      <button onClick={() => replay.current?.watch(m.t)} className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-semibold underline-offset-4 hover:underline">
                        <Play size={16} weight="fill" aria-hidden="true" /> Watch it<span className="sr-only">: {clock(m.t)}</span>
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      ) : r.report.measured && (
        <p className="mt-6 flex gap-3 rounded-2xl bg-mist p-4 text-[15px] leading-snug">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-volt"><Check size={14} weight="bold" aria-hidden="true" /></span>
          {fine || "Every rep measured right."}
        </p>
      ))}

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
          <h2 className="mt-9 text-xl">{r.visible ? "Your next set" : r.report.wrong ? "Check the exercise" : "How to film it"}</h2>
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

      <h2 className="mt-9 text-xl">See it done right</h2>
      <ul className="mt-3">
        <ExerciseRow item={r.exercise} />
      </ul>
      {r.visible && best && r.clip && (
        <button onClick={() => replay.current?.best()} className="mt-3 inline-flex min-h-11 items-center gap-2 font-semibold underline-offset-4 hover:underline">
          <Star size={18} weight="fill" className="text-ink" aria-hidden="true" />
          {r.report.bestClean ? `Watch your best rep (rep ${best.n})` : `Watch your closest rep (rep ${best.n})`}
        </button>
      )}

      <div className="mt-8 grid gap-3">
        <UploadButton size="lg" variant="ghost" onUpload={onAgain}>
          <UploadSimple size={18} weight="bold" aria-hidden="true" /> Check another set
        </UploadButton>
        <ButtonLink href="/app/train" size="lg">
          Back to training <ArrowRight size={18} weight="bold" aria-hidden="true" />
        </ButtonLink>
      </div>
      <p className="mt-6 text-center text-xs text-ink-3">
        Measured by your phone from every frame, plus an AI look at a few still frames. A camera guess, not medical advice. Stop if anything hurts.
      </p>
    </div>
  );
}

// A still with the pose on it, the joints at fault in red.
function StillPose({ still, lm, joints }: { still: Still; lm: Point[] | null; joints: number[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let alive = true;
    const img = new Image();
    img.onload = () => {
      const c = ref.current;
      if (!alive || !c) return;
      const { x0, y0, x1, y1 } = still.box; // the still is cropped to this part of the frame
      const local = lm?.map((p) => ({ ...p, x: (p.x - x0) / (x1 - x0), y: (p.y - y0) / (y1 - y0) })) ?? null;
      drawPose(c, { videoWidth: img.naturalWidth, videoHeight: img.naturalHeight }, local, new Set(joints), img, { whole: true });
    };
    img.src = still.url;
    return () => {
      alive = false;
    };
  }, [still, lm, joints]);
  return <canvas ref={ref} aria-hidden="true" className="h-40 w-28 shrink-0 rounded-2xl bg-ink" />;
}
