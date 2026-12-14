"use client";

import { useEffect, useRef, useState } from "react";
import { display } from "./section";

// The form check as a moving picture: a body (its pose points and bones) does 4 reps of an exercise, one of them with
// a fault the app really flags, in red, then turns into the next exercise. It runs only while on screen; with reduced
// motion it stays one still frame.

const J = ["head", "shoulder", "elbow", "wrist", "hip", "knee", "ankle", "toe"] as const;
type Joint = (typeof J)[number];
type Pose = Record<Joint, [number, number]>;
// x and y of each joint in J's order, in a 240 × 160 box with the floor at y = 146, facing right.
const pose = (...n: number[]) => Object.fromEntries(J.map((j, i) => [j, [n[2 * i], n[2 * i + 1]]])) as Pose;
const mix = (a: Pose, b: Pose, k: number) =>
  Object.fromEntries(J.map((j) => [j, [a[j][0] + (b[j][0] - a[j][0]) * k, a[j][1] + (b[j][1] - a[j][1]) * k]])) as Pose;

const squat = [pose(118, 30, 116, 46, 122, 66, 128, 54, 114, 86, 116, 116, 114, 146, 126, 146), pose(132, 73, 125, 86, 134, 104, 138, 90, 100, 118, 130, 121, 114, 146, 126, 146)];
const push = [pose(178, 94, 166, 100, 167, 122, 168, 144, 124, 115, 93, 126, 62, 137, 58, 146), pose(174, 121, 162, 126, 150, 130, 168, 144, 122, 130, 92, 134, 62, 137, 58, 146)];
const thrust = [pose(58, 104, 70, 108, 82, 114, 96, 122, 100, 134, 124, 116, 132, 146, 142, 146), pose(57, 102, 70, 106, 86, 100, 102, 98, 106, 106, 136, 114, 132, 146, 142, 146)];
const curl = [pose(120, 30, 118, 46, 124, 68, 127, 90, 117, 86, 118, 116, 117, 146, 129, 146), pose(120, 30, 118, 46, 124, 68, 135, 50, 117, 86, 118, 116, 117, 146, 129, 146)];

type Move = { name: string; a: Pose; b: Pose; bad: Pose; badRep: number; fault: string; joints: Joint[] };
// Each fault's words are the app's own (src/lib/form.ts).
const MOVES: Move[] = [
  { name: "Goblet squat", a: squat[0], b: squat[1], bad: mix(squat[0], squat[1], 0.5), badRep: 2, fault: "Not deep enough", joints: ["hip", "knee", "ankle"] },
  { name: "Push-up", a: push[0], b: push[1], bad: { ...push[1], hip: [122, 141], knee: [92, 140] }, badRep: 1, fault: "Hips sagging", joints: ["hip", "knee"] },
  { name: "Hip thrust", a: thrust[0], b: thrust[1], bad: mix(thrust[0], thrust[1], 0.55), badRep: 3, fault: "Hips not all the way up", joints: ["shoulder", "hip", "knee"] },
  { name: "Dumbbell curl", a: curl[0], b: curl[1], bad: { ...curl[1], head: [110, 32], shoulder: [110, 47], elbow: [118, 69], wrist: [131, 52] }, badRep: 2, fault: "Swinging your body", joints: ["shoulder", "hip"] },
];
const BONES: [Joint, Joint][] = [["shoulder", "head"], ["shoulder", "elbow"], ["elbow", "wrist"], ["shoulder", "hip"], ["hip", "knee"], ["knee", "ankle"], ["ankle", "toe"]];
const DOTS: Joint[] = ["shoulder", "elbow", "wrist", "hip", "knee", "ankle"];
const REPS = 4;
const REP = 1500;
const TURN = 700; // into the next exercise
const MOVE = REPS * REP + TURN;
const START = REP * 1.5; // the still frame: the bottom of the squat's 2nd rep

function frameAt(ms: number) {
  const t = ms % (MOVES.length * MOVE);
  const move = Math.floor(t / MOVE);
  const m = MOVES[move];
  const s = t - move * MOVE;
  if (s >= REPS * REP) {
    const k = (s - REPS * REP) / TURN;
    const eased = k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
    return { move, rep: REPS, p: 1, bad: false, pose: mix(m.a, MOVES[(move + 1) % MOVES.length].a, eased) };
  }
  const rep = Math.floor(s / REP);
  const p = (s % REP) / REP;
  return { move, rep, p, bad: rep === m.badRep && p > 0.3, pose: mix(m.a, rep === m.badRep ? m.bad : m.b, (1 - Math.cos(2 * Math.PI * p)) / 2) };
}

const still = frameAt(START);
const BONE = "stroke-paper/85";
const DOT = "fill-volt";

export function RepCheck() {
  const [shown, setShown] = useState({ move: still.move, rep: still.rep, bad: still.bad });
  const box = useRef<HTMLDivElement>(null);
  const bones = useRef<(SVGLineElement | null)[]>([]);
  const dots = useRef<(SVGCircleElement | null)[]>([]);
  const head = useRef<SVGCircleElement>(null);
  const kit = useRef<SVGGElement>(null);
  const fills = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = 0;
    let ms = START;
    let key = "";
    const draw = (now: number) => {
      ms += last ? Math.min(now - last, 100) : 0; // no jump after a pause
      last = now;
      const f = frameAt(ms);
      const red = (j: Joint) => f.bad && MOVES[f.move].joints.includes(j);
      BONES.forEach(([a, b], i) => {
        const line = bones.current[i];
        line?.setAttribute("x1", String(f.pose[a][0]));
        line?.setAttribute("y1", String(f.pose[a][1]));
        line?.setAttribute("x2", String(f.pose[b][0]));
        line?.setAttribute("y2", String(f.pose[b][1]));
        line?.setAttribute("class", red(a) && red(b) ? "stroke-alert" : BONE);
      });
      DOTS.forEach((j, i) => {
        dots.current[i]?.setAttribute("cx", String(f.pose[j][0]));
        dots.current[i]?.setAttribute("cy", String(f.pose[j][1]));
        dots.current[i]?.setAttribute("class", red(j) ? "fill-alert" : DOT);
      });
      head.current?.setAttribute("cx", String(f.pose.head[0]));
      head.current?.setAttribute("cy", String(f.pose.head[1]));
      kit.current?.setAttribute("transform", `translate(${f.pose.wrist[0]} ${f.pose.wrist[1]})`);
      fills.current.forEach((el, i) => el && (el.style.transform = `scaleX(${i < f.rep ? 1 : i === f.rep ? f.p : 0})`));
      const k = `${f.move}-${f.rep}-${f.bad}`;
      if (k !== key) {
        key = k;
        setShown({ move: f.move, rep: f.rep, bad: f.bad });
      }
      raf = requestAnimationFrame(draw);
    };
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (e.isIntersecting) raf = requestAnimationFrame(draw);
    });
    if (box.current) io.observe(box.current);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, []);

  const m = MOVES[shown.move];
  const turning = shown.rep === REPS;
  const next = (shown.move + 1) % MOVES.length;
  const kitFor = turning ? next : shown.move; // the next exercise's things fade in as the body turns into it
  const label = turning ? `Next: ${MOVES[next].name}` : `Rep ${shown.rep + 1} · ${shown.bad ? m.fault : "looks right"}`;

  return (
    <div
      ref={box}
      role="img"
      aria-label="The form check at work: a body's pose points do sets of goblet squats, push-ups, hip thrusts and dumbbell curls. In each set one rep turns red with what's wrong, like Not deep enough or Hips sagging."
    >
      <div className="rounded-3xl bg-ink p-4 text-paper shadow-[0_50px_100px_-40px_rgba(20,22,26,0.55)] sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span
            className={`inline-flex min-h-7 items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold transition-colors ${shown.bad ? "bg-alert text-paper" : turning ? "bg-paper/10 text-paper" : "bg-volt text-ink"}`}
          >
            {label}
          </span>
          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-paper/60">
            <span className="size-1.5 rounded-full bg-volt" />
            On your phone
          </span>
        </div>
        <svg viewBox="18 12 204 142" className="mt-2 w-full" aria-hidden="true">
          <line x1="8" y1="146.5" x2="232" y2="146.5" className="stroke-paper/15" />
          <g className={`fill-paper/20 stroke-paper/20 transition-opacity duration-500 ${kitFor === 2 ? "opacity-100" : "opacity-0"}`}>
            <rect x="26" y="110" width="50" height="9" rx="3" stroke="none" />
            <line x1="32" y1="119" x2="32" y2="146" strokeWidth="3" />
            <line x1="70" y1="119" x2="70" y2="146" strokeWidth="3" />
          </g>
          {BONES.map(([a, b], i) => (
            <line
              key={`${a}-${b}`}
              ref={(el) => {
                bones.current[i] = el;
              }}
              x1={still.pose[a][0]}
              y1={still.pose[a][1]}
              x2={still.pose[b][0]}
              y2={still.pose[b][1]}
              className={BONE}
              strokeWidth="3"
              strokeLinecap="round"
            />
          ))}
          <circle ref={head} cx={still.pose.head[0]} cy={still.pose.head[1]} r="7" className="fill-ink stroke-paper/85" strokeWidth="2.5" />
          <g ref={kit} transform={`translate(${still.pose.wrist[0]} ${still.pose.wrist[1]})`}>
            <circle cy="7" r="5.5" className={`fill-paper/35 transition-opacity duration-500 ${kitFor === 0 ? "opacity-100" : "opacity-0"}`} />
            <circle r="11" className={`fill-none stroke-paper/35 transition-opacity duration-500 ${kitFor === 2 ? "opacity-100" : "opacity-0"}`} strokeWidth="3" />
            <rect x="-8" y="-3" width="16" height="6" rx="2" className={`fill-paper/35 transition-opacity duration-500 ${kitFor === 3 ? "opacity-100" : "opacity-0"}`} />
          </g>
          {DOTS.map((j, i) => (
            <circle
              key={j}
              ref={(el) => {
                dots.current[i] = el;
              }}
              cx={still.pose[j][0]}
              cy={still.pose[j][1]}
              r="3.6"
              className={DOT}
            />
          ))}
        </svg>
        <div className="mt-2 flex items-baseline justify-between gap-3">
          <span className={`text-xl ${display}`}>{m.name}</span>
          <span className="text-sm text-paper/60 tnum">{Math.min(shown.rep + 1, REPS)} of {REPS} reps</span>
        </div>
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {Array.from({ length: REPS }, (_, i) => (
            <span key={i} className="h-1.5 overflow-hidden rounded-full bg-paper/15">
              <span
                ref={(el) => {
                  fills.current[i] = el;
                }}
                className={`block h-full origin-left rounded-full ${i === m.badRep ? "bg-alert" : "bg-volt"}`}
                style={{ transform: `scaleX(${i < still.rep ? 1 : i === still.rep ? still.p : 0})` }}
              />
            </span>
          ))}
        </div>
      </div>
      <ul aria-hidden="true" className="mt-4 flex flex-wrap justify-center gap-2 text-[13px] font-semibold">
        {MOVES.map((x, i) => (
          <li key={x.name} className={`rounded-full px-3 py-1.5 transition-colors ${i === shown.move ? "bg-ink text-paper" : "bg-mist text-ink-2"}`}>
            {x.name}
          </li>
        ))}
      </ul>
    </div>
  );
}
