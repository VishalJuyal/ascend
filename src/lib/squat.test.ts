import { describe, expect, it } from "vitest";
import { createSquatAnalyzer, framing, summarize, type LiveState, type Point, type PoseFrame } from "./squat";

const RAD = Math.PI / 180;

// A person facing the camera. thigh: degrees from vertical (90 = parallel). kneeIn: how far each
// knee moves toward the middle, in image widths. lean: torso degrees forward of upright.
function body({ thigh = 0, kneeIn = 0, lean = 0, ankleVis = 0.99 } = {}): PoseFrame {
  const ankleY = 0.88;
  const kneeY = ankleY - 0.2 * Math.cos(thigh * 0.3 * RAD); // shins tilt a little as you sink
  const hipY = kneeY - 0.2 * Math.cos(thigh * RAD);
  const shoulderY = hipY - 0.25;
  const p = (x: number, y: number, visibility = 0.99): Point => ({ x, y, z: 0, visibility });
  const image = Array.from({ length: 33 }, () => p(0.5, shoulderY - 0.1));
  [image[11], image[12]] = [p(0.42, shoulderY), p(0.58, shoulderY)];
  [image[23], image[24]] = [p(0.45, hipY), p(0.55, hipY)];
  [image[25], image[26]] = [p(0.44 + kneeIn, kneeY), p(0.56 - kneeIn, kneeY)];
  [image[27], image[28]] = [p(0.44, ankleY, ankleVis), p(0.56, ankleY, ankleVis)];
  // World: metres, hip-centred, y down, toward the camera is -z.
  const world = Array.from({ length: 33 }, () => ({ x: 0, y: 0, z: 0, visibility: 0.99 }));
  const [sy, sz] = [-0.5 * Math.cos(lean * RAD), -0.5 * Math.sin(lean * RAD)];
  [world[11], world[12]] = [{ x: -0.18, y: sy, z: sz, visibility: 0.99 }, { x: 0.18, y: sy, z: sz, visibility: 0.99 }];
  [world[23], world[24]] = [{ x: -0.1, y: 0, z: 0, visibility: 0.99 }, { x: 0.1, y: 0, z: 0, visibility: 0.99 }];
  return { image, world };
}

type Step = { f: PoseFrame | null; t: number };
const FPS_MS = 1000 / 30;

// n squats at 30 fps: smooth down and up over repMs, then standing for restMs. Faults grow with depth.
function squats(n: number, { peak = 100, repMs = 2000, restMs = 600, kneeIn = 0, lean = 35 } = {}): Step[] {
  const steps: Step[] = [];
  let t = 0;
  const stand = (ms: number) => {
    for (const end = t + ms; t < end; t += FPS_MS) steps.push({ f: body(), t });
  };
  stand(600);
  for (let i = 0; i < n; i++) {
    for (const start = t; t < start + repMs; t += FPS_MS) {
      const k = (1 - Math.cos((2 * Math.PI * (t - start)) / repMs)) / 2;
      steps.push({ f: body({ thigh: peak * k, kneeIn: kneeIn * k, lean: lean * k }), t });
    }
    stand(restMs);
  }
  return steps;
}

function run(steps: Step[], opts?: Parameters<typeof createSquatAnalyzer>[0]) {
  const a = createSquatAnalyzer(opts);
  a.start(0);
  const live: LiveState[] = steps.map(({ f, t }) => a.push(f, t));
  return { live, result: a.result(), cues: new Set(live.map((s) => s.cue?.text)) };
}

describe("squat analyzer", () => {
  it("counts 5 clean reps as 5 and scores them well", () => {
    const { live, result, cues } = run(squats(5));
    expect(result.reps).toBe(5);
    expect(live.at(-1)?.reps).toBe(5);
    expect(result.shortReps).toBe(0);
    expect(result.depth.verdict).toBe("Deep");
    expect(result.knees.verdict).toBe("Tracking well");
    expect(result.torso.verdict).toBe("Upright");
    expect(result.score).toBeGreaterThanOrEqual(90);
    expect(result.score).toBeLessThanOrEqual(100);
    expect(cues.has("Nice one")).toBe(true);
    expect(result.tips.length).toBeGreaterThanOrEqual(2);
    expect(result.tips.length).toBeLessThanOrEqual(3);
  });

  it("ignores small bobs and jitter", () => {
    const steps = squats(8, { peak: 25, repMs: 900, restMs: 200 }).map(({ f, t }, i) => {
      // ±1.5% noise on every y so the thigh ratio wobbles
      const wobble = (p: Point) => ({ ...p, y: p.y * (1 + 0.015 * Math.sin(i * 2.3)) });
      return { f: f && { ...f, image: f.image.map(wobble) }, t };
    });
    const { result } = run(steps);
    expect(result.reps).toBe(0);
    expect(result.shortReps).toBe(0);
  });

  it("counts shallow reps but flags them", () => {
    const { result, cues } = run(squats(5, { peak: 70 }));
    expect(result.reps).toBe(5);
    expect(result.depth.verdict).toBe("Shallow");
    expect(result.depth.score).toBeLessThan(0.6);
    expect(result.tips[0]).toMatch(/lower/);
    expect(cues.has("Go a bit lower")).toBe(true);
  });

  it("does not count half reps that turn back early", () => {
    const { result, cues } = run(squats(4, { peak: 50 }));
    expect(result.reps).toBe(0);
    expect(result.shortReps).toBe(4);
    expect(result.depth.score).toBe(0);
    expect(result.tips[0]).toMatch(/4 reps stopped short/);
    expect(cues.has("Go a bit lower")).toBe(true);
  });

  it("flags knee caving", () => {
    const { live, result, cues } = run(squats(5, { kneeIn: 0.025 }));
    expect(result.reps).toBe(5);
    expect(result.knees.verdict).toBe("Caving in");
    expect(result.knees.detail).toBe("Caved in on 5 of 5 reps");
    expect(result.tips.some((t) => /knees drifted in on 5 reps/.test(t))).toBe(true);
    expect(live.some((s) => s.faults.knees)).toBe(true);
    expect(cues.has("Knees out")).toBe(true);
    expect(result.score).toBeLessThan(run(squats(5)).result.score);
  });

  it("flags a dropping chest", () => {
    const { result, cues } = run(squats(5, { lean: 70 }));
    expect(result.torso.verdict).toBe("Leaning forward");
    expect(cues.has("Chest up")).toBe(true);
  });

  it("calls out fast reps", () => {
    const { result } = run(squats(6, { repMs: 1000, restMs: 100 }));
    expect(result.reps).toBe(6);
    expect(result.tempo.verdict).toBe("Fast");
    expect(result.tips.some((t) => /moving fast/.test(t))).toBe(true);
  });

  it("handles missing frames", () => {
    const steps = squats(5)
      .map((s, i) => (i % 4 === 0 ? { ...s, f: null } : s)) // dropped detections
      .map((s, i) => (i % 7 === 0 && s.f ? { ...s, f: body({ ankleVis: 0.1 }) } : s)) // feet unseen
      .filter((s) => !(s.t > 3000 && s.t < 3300)); // a short stall
    expect(run(steps).result.reps).toBe(5);
  });

  it("drops a rep when the body is lost mid-rep", () => {
    const steps = squats(5);
    const start = 600 + 2 * 2600 + 700; // inside the third rep
    const { result, cues } = run(steps.map((s) => (s.t > start && s.t < start + 1400 ? { ...s, f: null } : s)));
    expect(result.reps).toBe(4);
    expect(cues.has("Step into the frame")).toBe(true);
  });

  it("only calibrates before start, using the countdown to learn standing", () => {
    const a = createSquatAnalyzer();
    const before = squats(2).map(({ f, t }) => a.push(f, t)); // squats during the countdown don't count
    expect(before.every((s) => s.reps === 0 && s.cue == null)).toBe(true);
    const t0 = 6000;
    a.start(t0);
    const after = squats(3, { kneeIn: 0.025 }).map(({ f, t }) => a.push(f, t0 + t));
    expect(after.at(-1)?.reps).toBe(3);
    expect(a.result()).toMatchObject({ reps: 3, knees: { verdict: "Caving in" } });
  });

  it("gives a useful result when nobody squats", () => {
    const { result } = run(Array.from({ length: 300 }, (_, i) => ({ f: i % 2 ? null : body(), t: i * FPS_MS })));
    expect(result).toMatchObject({ reps: 0, score: 0, shortReps: 0 });
    expect(result.tips).toHaveLength(2);
    expect(result.seconds).toBe(10);
  });
});

describe("framing", () => {
  it("knows when the whole body is in view", () => {
    expect(framing(body())).toBe("ok");
    expect(framing(null)).toBe("none");
    expect(framing(body({ ankleVis: 0.2 }))).toBe("feet");
    expect(framing(body(), { x0: 0, y0: 0.2, x1: 1, y1: 0.8 })).toBe("feet"); // ankles below what's on screen
    expect(framing(body(), { x0: 0.43, y0: 0, x1: 1, y1: 1 })).toBe("side");
  });

  // Turned deg° from the camera: world points rotate about the vertical and image points close in on the
  // middle. hideFar: the far knee and ankle hide behind the near leg, as MediaPipe reports them side-on.
  const turned = (f: PoseFrame, deg: number, hideFar = false): PoseFrame => {
    const [c, s] = [Math.cos(deg * RAD), Math.sin(deg * RAD)];
    return {
      world: f.world!.map((p) => ({ ...p, x: p.x * c - (p.z ?? 0) * s, z: p.x * s + (p.z ?? 0) * c })),
      image: f.image.map((p, i) => ({ ...p, x: 0.5 + (p.x - 0.5) * c, visibility: hideFar && (i === 26 || i === 28) ? 0.3 : p.visibility })),
    };
  };
  const sideOn = (steps: Step[]) => steps.map((s) => ({ ...s, f: s.f && turned(s.f, 80, true) }));

  it("asks only a clearly side-on user to face the phone", () => {
    expect(framing(turned(body(), 40))).toBe("ok");
    expect(framing(turned(body(), 75))).toBe("turn");
    expect(framing(turned(body(), 80, true))).toBe("turn"); // one whole leg is enough side-on
    expect(framing(turned(body(), 0, true))).toBe("feet"); // but not facing the phone
  });

  it("keeps counting a side-on user but skips the knee check", () => {
    const { result, cues } = run(sideOn(squats(4)));
    expect(result.reps).toBe(4);
    expect(result.knees.verdict).toBe("Couldn't tell");
    expect(cues.has("Face the phone")).toBe(true);
  });

  it("counts an uploaded side-on video without asking anyone to turn", () => {
    const { result, cues } = run(sideOn(squats(4)), { recorded: true });
    expect(result.reps).toBe(4);
    expect(cues.has("Face the phone")).toBe(false);
  });

  // Side-on shows the true lean; the limits are set on the front view, which reads it low.
  it("judges side-on lean on the front-on scale", () => {
    expect(run(sideOn(squats(4, { lean: 50 }))).result.torso.verdict).toBe("Upright");
    expect(run(sideOn(squats(4, { lean: 75 }))).result.torso.verdict).toBe("Leaning forward");
  });
});

describe("summarize", () => {
  it("praises a clean set and suggests a next step", () => {
    const rep = (i: number) => ({ start: i * 2500, bottom: i * 2500 + 1000, end: i * 2500 + 1800, depth: 98, knees: 1.05, lean: 30 });
    const r = summarize([0, 1, 2, 3].map(rep));
    expect(r.score).toBe(100);
    expect(r.tips).toEqual([
      "Great depth: your hips reached knee height on 4 of 4 reps.",
      expect.stringMatching(/^Ready for more\?/),
    ]);
  });
});
