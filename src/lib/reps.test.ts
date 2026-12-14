import { describe, expect, it } from "vitest";
import { countReps, frameTimes, jointAngles, personBox, segmentReps, type PoseSample } from "./reps";
import type { Point } from "./squat";

// A made-up set: 32 pose numbers, a few of which swing with each rep, plus the model's jitter.
function set({ reps, seconds, phase = 0, swing = 0.8, jitter = 0.02, amps = [] }: { reps: number; seconds: number; phase?: number; swing?: number; jitter?: number; amps?: number[] }): PoseSample[] {
  let seed = 7;
  const noise = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2 * jitter;
  return Array.from({ length: Math.round(seconds * 30) }, (_, i) => {
    const t = (i / 30) * 1000;
    const amp = amps[Math.floor((t / (seconds * 1000)) * reps)] ?? 1;
    const a = ((1 - Math.cos((2 * Math.PI * reps * t) / (seconds * 1000) + phase)) / 2) * swing * amp; // 0 = start, swing = far end
    return { t, v: Array.from({ length: 32 }, (_, j) => (j === 9 ? a : j === 10 ? -a * 0.6 : j === 21 ? a * 0.3 : 0) + noise()) };
  });
}

describe("countReps", () => {
  it("counts each swing away and back as a rep", () => {
    expect(countReps(set({ reps: 8, seconds: 20 }))).toHaveLength(8);
    expect(countReps(set({ reps: 12, seconds: 30, swing: 0.4 }))).toHaveLength(12);
  });

  it("counts the same when the set starts at the far end", () => {
    expect(countReps(set({ reps: 8, seconds: 20, phase: Math.PI }))).toHaveLength(8);
  });

  it("finds no reps in a body holding still", () => {
    expect(countReps(set({ reps: 0, seconds: 20, swing: 0 }))).toEqual([]);
  });

  it("times each rep's start before its far end", () => {
    const reps = countReps(set({ reps: 5, seconds: 15 }));
    for (const r of reps) {
      expect(r.far).toBeGreaterThan(r.start);
      expect(r.end).toBeGreaterThan(r.far);
    }
    expect(reps[0].far).toBeCloseTo(1500, -2); // the first rep's far end is half a 3 s rep in
  });
});

describe("segmentReps", () => {
  it("tells half reps apart from full ones, with when each happened", () => {
    const { reps, partial } = segmentReps(set({ reps: 6, seconds: 18, amps: [1, 1, 0.55, 1, 0.55, 1] }));
    expect(reps).toHaveLength(4);
    expect(partial).toHaveLength(2);
    expect(partial[0].far).toBeCloseTo(7500, -2); // the third 3 s rep, half way through
    for (const r of partial) expect(r.end).toBeGreaterThan(r.far);
  });

  it("doesn't count a small wobble as a half rep", () => {
    expect(segmentReps(set({ reps: 6, seconds: 18, amps: [1, 1, 0.2, 1, 1, 1] })).partial).toEqual([]);
  });
});

describe("frameTimes", () => {
  it("takes the start and far end of the first, middle and last reps", () => {
    const reps = [1, 2, 3, 4, 5].map((n) => ({ start: n * 1000, far: n * 1000 + 500, end: n * 1000 + 900 }));
    expect(frameTimes(reps, 6000)).toEqual([1000, 1500, 3000, 3500, 5000, 5500]);
  });

  it("spreads frames evenly over a hold", () => {
    expect(frameTimes([], 6000)).toEqual([500, 1500, 2500, 3500, 4500, 5500]);
  });
});

it("joint angles stay the same when the person turns or the camera moves back", () => {
  const body = Array.from({ length: 33 }, (_, i): Point => ({ x: Math.sin(i) * 0.3, y: i * 0.04 - 0.6, z: Math.cos(i * 1.7) * 0.2 }));
  const turned = body.map(({ x, y, z = 0 }) => ({ x: (x * Math.cos(1) - z * Math.sin(1)) * 2, y: y * 2, z: (x * Math.sin(1) + z * Math.cos(1)) * 2 }));
  const a = jointAngles(body)!;
  jointAngles(turned)!.forEach((x, i) => expect(x).toBeCloseTo(a[i], 6));
});

it("personBox frames the person with some room, inside the picture", () => {
  const pose = [{ x: 0.4, y: 0.2 }, { x: 0.6, y: 0.9 }, ...Array.from({ length: 31 }, () => ({ x: 0.5, y: 0.5 }))];
  const b = personBox(pose);
  expect(b.x0).toBeCloseTo(0.35, 6);
  expect(b.x1).toBeCloseTo(0.65, 6);
  expect(b.y0).toBeCloseTo(0.075, 6);
  expect(b.y1).toBe(1);
});
