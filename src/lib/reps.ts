// Reps of any exercise, from the pose in each frame of an uploaded set. Whatever the exercise, a set is the joints
// bending and straightening between two positions, so the biggest way the joint angles change (their first
// principal component) swings once per rep. Each swing away from the starting position and back is one rep.
// Angles come from the model's 3D pose, so they don't change when the camera moves or the person turns.
import type { Point } from "./squat";

const MIN_SWING = 0.25; // radians (about 15°): less is a still body and the model's jitter
const MIN_REP_MS = 400;

export type PoseSample = { t: number; v: number[] }; // t: ms into the video
// ms: when it left the starting position, its far end, and when it was back
export type CountedRep = { start: number; far: number; end: number };

// The angle at b, in radians, between a and c.
function angle(a: Point, b: Point, c: Point) {
  const u = [a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0)];
  const w = [c.x - b.x, c.y - b.y, (c.z ?? 0) - (b.z ?? 0)];
  const cos = (u[0] * w[0] + u[1] * w[1] + u[2] * w[2]) / (Math.hypot(...u) * Math.hypot(...w));
  return Math.acos(Math.min(1, Math.max(-1, cos || 0)));
}

/** Knees, hips, elbows, shoulders, ankles (each side) and how far apart the thighs are: between them they move in
 * every exercise in the plans. world: the model's 3D landmarks (MediaPipe pose indexes). */
export function jointAngles(world: Point[]): number[] | null {
  if (world.length < 33) return null;
  const P = world;
  const hips = { x: (P[23].x + P[24].x) / 2, y: (P[23].y + P[24].y) / 2, z: ((P[23].z ?? 0) + (P[24].z ?? 0)) / 2 };
  return [
    angle(P[23], P[25], P[27]), angle(P[24], P[26], P[28]), // knees
    angle(P[11], P[23], P[25]), angle(P[12], P[24], P[26]), // hips
    angle(P[11], P[13], P[15]), angle(P[12], P[14], P[16]), // elbows
    angle(P[23], P[11], P[13]), angle(P[24], P[12], P[14]), // shoulders
    angle(P[25], P[27], P[31]), angle(P[26], P[28], P[32]), // ankles
    angle(P[25], hips, P[26]), // thighs apart
  ];
}

/** The part of a frame the person fills, with some room around them, in 0–1 coordinates. */
export function personBox(image: Point[], pad = 0.15) {
  const xs = image.map((p) => p.x);
  const ys = image.map((p) => p.y);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const px = (x1 - x0) * pad + 0.02;
  const py = (y1 - y0) * pad + 0.02;
  return { x0: Math.max(0, x0 - px), y0: Math.max(0, y0 - py), x1: Math.min(1, x1 + px), y1: Math.min(1, y1 + py) };
}

/** The reps in a set, with when each one started, reached its far end and came back. */
export const countReps = (samples: PoseSample[]) => segmentReps(samples).reps;

/** The reps, and the half reps: moves that went at least 45% of the way and turned back before 70%. */
export function segmentReps(samples: PoseSample[]): { reps: CountedRep[]; partial: CountedRep[] } {
  const none = { reps: [], partial: [] };
  if (samples.length < 10) return none;
  const d = samples[0].v.length;
  const mean = Array.from({ length: d }, (_, j) => samples.reduce((s, x) => s + x.v[j], 0) / samples.length);
  const cov = Array.from({ length: d }, () => new Array<number>(d).fill(0));
  for (const { v } of samples) {
    for (let a = 0; a < d; a++) for (let b = 0; b < d; b++) cov[a][b] += (v[a] - mean[a]) * (v[b] - mean[b]);
  }
  let dir = new Array<number>(d).fill(1 / Math.sqrt(d)); // power iteration: the direction the pose changes most
  for (let k = 0; k < 60; k++) {
    const next = cov.map((row) => row.reduce((s, c, j) => s + c * dir[j], 0));
    const len = Math.hypot(...next) || 1;
    dir = next.map((x) => x / len);
  }
  const raw = samples.map(({ v }) => v.reduce((s, x, j) => s + (x - mean[j]) * dir[j], 0));
  // Smoothed over 0.2 s, so the model's jitter can't cross the thresholds back and forth.
  const sig = raw.map((_, i) => {
    let sum = 0;
    let n = 0;
    for (let k = 0; k < raw.length; k++) {
      if (Math.abs(samples[k].t - samples[i].t) > 100) continue;
      sum += raw[k];
      n++;
    }
    return sum / n;
  });
  const sorted = [...sig].sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.05)];
  const hi = sorted[Math.floor(sorted.length * 0.95)];
  if (hi - lo < MIN_SWING) return none;
  // 0 is the position the set starts in, 1 the far end of a rep.
  const startHigh = [...sig.slice(0, 10)].sort((a, b) => a - b)[5] > (lo + hi) / 2;
  const f = sig.map((x) => (startHigh ? hi - x : x - lo) / (hi - lo));

  const reps: CountedRep[] = [];
  const partial: CountedRep[] = [];
  let leftAt = -1; // when the current move left the starting position
  let far = -1; // index of a rep's far end so far
  let peak = -1; // index of the highest point of a move that hasn't reached 0.7 (yet)
  for (let i = 0; i < f.length; i++) {
    const t = samples[i].t;
    if (f[i] < 0.3) {
      if (far >= 0 && t - leftAt >= MIN_REP_MS) reps.push({ start: leftAt, far: samples[far].t, end: t });
      else if (far < 0 && peak >= 0 && f[peak] >= 0.45 && t - leftAt >= MIN_REP_MS) partial.push({ start: leftAt, far: samples[peak].t, end: t });
      far = peak = -1;
      leftAt = t;
    } else if (far >= 0 || f[i] > 0.7) {
      if (far < 0 || f[i] > f[far]) far = i;
    } else if (peak < 0 || f[i] > f[peak]) peak = i;
  }
  // The video ended on the way back from the last rep's far end: still a rep.
  const last = samples[samples.length - 1].t;
  if (far >= 0 && last - leftAt >= MIN_REP_MS) reps.push({ start: leftAt, far: samples[far].t, end: last });
  return { reps, partial };
}

/** When to take the still frames the coach looks at: the start and far end of the first, middle and last reps, or
 * evenly spread when there are no reps to go by (holds, carries). */
export function frameTimes(reps: CountedRep[], durationMs: number, count = 6): number[] {
  const picked = [...new Set([0, Math.floor(reps.length / 2), reps.length - 1])].filter((i) => reps[i]).flatMap((i) => [reps[i].start, reps[i].far]);
  if (picked.length >= 4) return picked;
  const k = count - picked.length;
  return [...picked, ...Array.from({ length: k }, (_, i) => Math.round(((i + 0.5) / k) * durationMs))].sort((a, b) => a - b);
}
