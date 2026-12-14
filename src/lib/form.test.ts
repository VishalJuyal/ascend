import { describe, expect, it } from "vitest";
import { analyzeSet, forReplay, hasSetup, offLine, type TrackFrame } from "./form";
import type { Point } from "./squat";
import { EXERCISES, canCheck } from "./workouts";

// A made-up person: the direction of each body part in degrees (0 = forward, 90 = up), filmed from the side or front.
type Body = { torso: number; thigh: number; shin: number; upper: number; fore: number; knees?: number };
const SIZE = { width: 1000, height: 1000 };
function frame(t: number, b: Body, view: "side" | "front"): TrackFrame {
  const go = ([u, v]: number[], deg: number, len: number) => [u + len * Math.cos((deg * Math.PI) / 180), v + len * Math.sin((deg * Math.PI) / 180)];
  const hip = [0, 0];
  const shoulder = go(hip, b.torso, 0.5);
  const knee = go(hip, b.thigh, 0.42);
  const ankle = go(knee, b.shin, 0.42);
  const elbow = go(shoulder, b.upper, 0.3);
  const wrist = go(elbow, b.fore, 0.27);
  const at: [number[], number][] = Array.from({ length: 33 }, () => [go(shoulder, b.torso, 0.25), 0]); // the face
  const pairs: [number, number[], number][] = [
    [11, shoulder, 0.18], [13, elbow, 0.2], [15, wrist, 0.2], [17, wrist, 0.2], [19, wrist, 0.2], [21, wrist, 0.2],
    [23, hip, 0.1], [25, knee, b.knees ?? 0.1], [27, ankle, 0.1], [29, ankle, 0.1], [31, go(ankle, b.shin + 90, 0.15), 0.1],
  ];
  for (const [i, p, wide] of pairs) [at[i], at[i + 1]] = [[p, wide], [p, -wide]]; // left and right
  const world = at.map(([[u, v], lat]): Point => (view === "side" ? { x: u, y: -v, z: lat } : { x: lat, y: -v, z: -u }));
  const image = at.map(([[u, v], lat]): Point => ({ x: 0.5 + 0.25 * (view === "side" ? u : lat), y: 0.6 - 0.25 * v }));
  return { t, image, world };
}
/** A set at 30 frames a second. body(p, rep): the pose p of the way from the start (0) to the far end (1) of a rep.
 * from: how far into a rep the video starts (0.5: at the far end). */
function set(reps: number, seconds: number, body: (p: number, rep: number) => Body, view: "side" | "front" = "side", from = 0): TrackFrame[] {
  let seed = 3;
  const jitter = () => ((seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5) * 2; // ±1°
  return Array.from({ length: seconds * 30 }, (_, i) => {
    const t = (i / 30) * 1000;
    const cycle = (t / (seconds * 1000)) * reps + from;
    const b = body((1 - Math.cos(2 * Math.PI * cycle)) / 2, Math.floor(cycle));
    return frame(t, { ...b, torso: b.torso + jitter(), thigh: b.thigh + jitter(), upper: b.upper + jitter() }, view);
  });
}

// Hip thrust from the side: lying back on a bench, hips from the floor up to a straight line with shoulders and knees.
// top: how far past straight the hips go at the top (negative: short of it). size: how much of the rep it does.
const thrust = (top = 0, size: (rep: number) => number = () => 1) => (p: number, rep: number): Body => {
  const q = p * size(rep);
  return { torso: 130 + q * (50 + top), thigh: 50 - q * (50 + top), shin: -70 - 20 * q, upper: 310 + q * (50 + top), fore: 310 + q * (50 + top) };
};
// Push-up from the side: body line up from the feet, elbows from straight to 90°. sag: hips below the line, degrees.
const pushUp = (sag = 0) => (p: number): Body => {
  const line = 15 - 10 * p;
  return { torso: line + sag / 2, thigh: 180 + line - sag / 2, shin: 180 + line - sag / 2, upper: -90 - 45 * p, fore: -90 + 45 * p };
};
// Squat: thighs and shins bend, the chest leans. knees: how wide the knees are at the bottom (front view, 0.1 = over the feet).
const squat = ({ thigh = 80, shin = 25, lean = 35, knees = 0.12 } = {}) => (p: number): Body => ({
  torso: 90 - lean * p, thigh: -90 + thigh * p, shin: -90 - shin * p, upper: -100, fore: 60, knees: 0.1 + (knees - 0.1) * p,
});
// Curl: elbows from 170° to 40°. swing: the body leaning back on the way up; drift: the elbows moving forward.
const curl = ({ swing = 3, drift = 10 } = {}) => (p: number): Body => {
  const upper = -90 + swing * p + drift * p;
  return { torso: 90 + swing * p, thigh: -90, shin: -90, upper, fore: upper + 180 - (170 - 130 * p) };
};

const checks = (r: ReturnType<typeof analyzeSet>) => r.moments.map((m) => m.check).sort();

describe("analyzeSet", () => {
  it("finds no faults in a clean hip thrust, and picks a clean best rep", () => {
    const r = analyzeSet("hip_thrust", set(5, 15, thrust()), SIZE);
    expect(r).toMatchObject({ wrong: null, side: true, count: 5, measured: true, bestClean: true });
    expect(r.moments).toEqual([]);
    expect(r.score).toBe(100);
  });

  it("catches hips that stop short at the top, with the rep, the moment and the joints", () => {
    const r = analyzeSet("hip_thrust", set(5, 15, thrust(-18)), SIZE);
    expect(checks(r)).toEqual(["top"]);
    const m = r.moments[0];
    expect(m.label).toBe("Hips not all the way up");
    expect(m.rep).toBeGreaterThanOrEqual(1);
    expect((m.t % 3000) / 3000).toBeCloseTo(0.5, 1); // at the top: half way through a 3 s rep
    expect(m.joints).toEqual(expect.arrayContaining([23, 24]));
    expect(r.score).toBeLessThanOrEqual(65);
    expect(r.notes.join(" ")).toMatch(/short of a straight line/);
  });

  it("finds the top whichever end of a rep the video starts at", () => {
    expect(checks(analyzeSet("hip_thrust", set(5, 15, thrust(), "side", 0.5), SIZE))).toEqual([]);
    expect(checks(analyzeSet("hip_thrust", set(5, 15, thrust(-18), "side", 0.5), SIZE))).toEqual(["top"]);
  });

  it("catches a set of small pulses that never lower the hips", () => {
    expect(checks(analyzeSet("hip_thrust", set(8, 16, (p) => thrust()(1 - 0.25 * p, 0)), SIZE))).toContain("depth");
  });

  it("catches the lower back arching past straight at the top", () => {
    expect(checks(analyzeSet("hip_thrust", set(5, 15, thrust(12)), SIZE))).toEqual(["arch"]);
  });

  it("calls the small moves half reps, and doesn't count them", () => {
    const r = analyzeSet("hip_thrust", set(6, 18, thrust(0, (rep) => (rep === 2 || rep === 4 ? 0.55 : 1))), SIZE);
    expect(r.count).toBe(4);
    expect(checks(r)).toEqual(["half"]);
    expect(r.reps.filter((x) => x.n == null)).toHaveLength(2);
  });

  it("catches a set with no pause at the top", () => {
    expect(checks(analyzeSet("hip_thrust", set(10, 10, thrust()), SIZE))).toEqual(["pause"]);
  });

  it("catches sagging hips in a push-up, and passes a straight one", () => {
    expect(checks(analyzeSet("push_up", set(5, 12, pushUp()), SIZE))).toEqual([]);
    const r = analyzeSet("push_up", set(5, 12, pushUp(24)), SIZE);
    expect(checks(r)).toEqual(["sag"]);
    expect(r.moments[0].joints).toEqual(expect.arrayContaining([23, 25, 27]));
  });

  it("checks squat depth from the side, and knees caving in from the front", () => {
    expect(checks(analyzeSet("back_squat", set(5, 15, squat()), SIZE))).toEqual([]);
    expect(checks(analyzeSet("back_squat", set(5, 15, squat({ thigh: 40, shin: 10 })), SIZE))).toEqual(["depth"]);
    const front = analyzeSet("back_squat", set(5, 15, squat({ knees: 0.05 }), "front"), SIZE);
    expect(front.side).toBe(false);
    expect(checks(front)).toEqual(["knees"]);
  });

  it("catches a curl swung up with the body and elbows moving forward", () => {
    expect(checks(analyzeSet("biceps_curl", set(6, 15, curl()), SIZE))).toEqual([]);
    expect(checks(analyzeSet("biceps_curl", set(6, 15, curl({ swing: 25, drift: 45 })), SIZE))).toEqual(["drift", "swing"]);
  });

  it("catches reps that are too fast", () => {
    expect(checks(analyzeSet("back_squat", set(10, 7, squat()), SIZE))).toContain("fast");
  });

  it("says a video is a different exercise when the body lies wrong the whole time", () => {
    const standing = analyzeSet("hip_thrust", set(5, 15, squat()), SIZE);
    expect(standing.wrong).toMatch(/upright the whole video/);
    expect(standing.score).toBeNull();
    expect(analyzeSet("back_squat", set(5, 12, pushUp()), SIZE).wrong).toMatch(/lying down the whole video/);
    // A push-up filmed head-on looks upright in the picture, but not in 3D.
    expect(analyzeSet("push_up", set(5, 12, pushUp(), "front"), SIZE).wrong).toBeNull();
  });

  it("leaves the score to the coach for cardio", () => {
    const r = analyzeSet("jumping_jack", set(5, 15, squat()), SIZE);
    expect(r.measured).toBe(false);
    expect(r.score).toBeNull();
  });

  it("has a setup for every exercise the form check takes", () => {
    expect(Object.keys(EXERCISES).filter((k) => canCheck(k) && !hasSetup(k))).toEqual([]);
  });
});

it("offLine is positive above the line and negative below it", () => {
  const [a, c] = [{ x: 0.2, y: 0.5 }, { x: 0.8, y: 0.5 }];
  expect(offLine(a, { x: 0.5, y: 0.4 }, c, 100, 100)).toBeGreaterThan(30);
  expect(offLine(a, { x: 0.5, y: 0.6 }, c, 100, 100)).toBeLessThan(-30);
  expect(offLine(a, { x: 0.5, y: 0.5 }, c, 100, 100)).toBeCloseTo(0, 6);
  expect(offLine({ x: 0.5, y: 0.1 }, { x: 0.5, y: 0.5 }, { x: 0.5, y: 0.9 }, 100, 100)).toBeNull(); // standing: no above or below
});

describe("forReplay", () => {
  const still = (t: number) => ({ t, url: `data:${t}` });
  it("keeps the 2D pose, rounded, and only the stills shown at the moments to fix", () => {
    const r = forReplay({
      track: [{ t: 0, image: [{ x: 0.123456, y: 0.5, z: 0.3, visibility: 0.98765, presence: 1 }], world: [{ x: 1, y: 2 }] }],
      stills: [0, 250, 500, 750, 1000].map(still),
      report: { moments: [{ t: 740 }, { t: 260 }] },
      shots: [{ t: 750 }],
    });
    expect(r.track).toEqual([{ t: 0, image: [{ x: 0.123, y: 0.5, visibility: 0.988 }], world: [] }]);
    expect(r.stills.map((s) => s.t)).toEqual([250, 750]);
  });

  it("has no stills to keep when there were none", () => {
    expect(forReplay({ track: [], stills: [], report: { moments: [{ t: 5 }] }, shots: [] }).stills).toEqual([]);
  });
});
