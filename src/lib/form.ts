// The form check's measurements. For an uploaded set, the phone finds the pose in every frame (MediaPipe); this
// measures every rep from it and finds the faults code can measure, each with its rep, the moment it shows and the
// joints it's at. The score comes from these measurements. The AI coach only explains them and adds what it can see
// in a few frames (grip, head, feet), so a set whose hips stop short can't be called "good" on looks.
// Pure (no DOM), so tests feed it made-up poses.
import { jointAngles, segmentReps, type CountedRep } from "./reps";
import type { Point } from "./squat";

export type TrackFrame = { t: number; image: Point[]; world: Point[] }; // t: ms into the video
export type Check =
  | "depth" | "top" | "lockout" | "sag" | "pike" | "arch" | "lean" | "knees" | "flare" | "swing" | "drift"
  | "softKnees" | "feetFar" | "feetNear" | "high" | "half" | "fast" | "pause";
/** A fault at one moment: what it is, how to fix it, and the joints to mark. rep: 1 for the first full rep, null for a
 * half rep, 0 in a hold. */
export type Moment = { check: Check; rep: number | null; t: number; label: string; fix: string; detail: string; joints: number[] };
/** A rep (n: 1, 2, …) or half rep (n: null), and the faults found in it. */
export type RepReport = CountedRep & { n: number | null; faults: Moment[] };
export type SetReport = {
  measured: boolean; // the score comes from measurements (false: cardio, holds filmed from the front, joints unclear)
  wrong: string | null; // the body lies unlike this exercise for the whole video, so it's a different exercise
  side: boolean; // filmed from the side
  reps: RepReport[]; // full and half reps, in time order
  count: number; // full reps
  moments: Moment[]; // the worst moment of each fault, most costly first
  score: number | null;
  best: number | null; // index in reps of the cleanest full rep
  bestClean: boolean; // that rep has no faults
  notes: string[]; // what was measured, for the AI coach
};

type Family = "squat" | "lunge" | "hinge" | "bridge" | "push" | "press" | "pull" | "curl" | "extend" | "raise"
  | "legCurl" | "legExtension" | "calf" | "kneeRaise" | "plank" | "wallSit" | "reps" | "none";
// body: how the torso lies for a whole set, to catch a video of a different exercise ("up": upright, "flat": lying,
// or on hands and knees). "any" for exercises in between (rows bent over, incline press) or that pass through both.
const SETUP: Record<string, { family: Family; body: "up" | "flat" | "any" }> = {
  bench_press: { family: "push", body: "flat" }, incline_db_press: { family: "push", body: "any" },
  db_bench_press: { family: "push", body: "flat" }, push_up: { family: "push", body: "flat" },
  pike_push_up: { family: "push", body: "any" }, chair_dip: { family: "push", body: "up" },
  db_shoulder_press: { family: "press", body: "up" }, overhead_press: { family: "press", body: "up" },
  lateral_raise: { family: "raise", body: "up" }, triceps_pushdown: { family: "extend", body: "any" },
  overhead_triceps: { family: "extend", body: "up" }, lat_pulldown: { family: "pull", body: "up" },
  pull_up: { family: "pull", body: "up" }, barbell_row: { family: "pull", body: "any" }, db_row: { family: "pull", body: "any" },
  cable_row: { family: "pull", body: "up" }, backpack_row: { family: "pull", body: "any" }, table_row: { family: "pull", body: "any" },
  face_pull: { family: "pull", body: "up" }, biceps_curl: { family: "curl", body: "up" }, hammer_curl: { family: "curl", body: "up" },
  backpack_curl: { family: "curl", body: "up" }, towel_curl: { family: "curl", body: "up" },
  back_squat: { family: "squat", body: "up" }, goblet_squat: { family: "squat", body: "up" }, bw_squat: { family: "squat", body: "up" },
  leg_press: { family: "squat", body: "any" }, wall_sit: { family: "wallSit", body: "up" },
  walking_lunge: { family: "lunge", body: "up" }, split_squat: { family: "lunge", body: "up" },
  reverse_lunge: { family: "lunge", body: "up" }, chair_split_squat: { family: "lunge", body: "up" }, step_up: { family: "reps", body: "up" },
  rdl: { family: "hinge", body: "any" }, deadlift: { family: "hinge", body: "any" }, single_leg_rdl: { family: "hinge", body: "any" },
  kb_swing: { family: "hinge", body: "any" }, hip_thrust: { family: "bridge", body: "flat" }, glute_bridge: { family: "bridge", body: "flat" },
  leg_curl: { family: "legCurl", body: "any" }, towel_leg_curl: { family: "legCurl", body: "flat" },
  leg_extension: { family: "legExtension", body: "up" }, calf_raise: { family: "calf", body: "up" },
  step_calf_raise: { family: "calf", body: "up" }, plank: { family: "plank", body: "flat" },
  hanging_knee_raise: { family: "kneeRaise", body: "up" }, dead_bug: { family: "reps", body: "flat" },
  superman: { family: "reps", body: "flat" }, reverse_snow_angel: { family: "reps", body: "flat" },
  donkey_kick: { family: "reps", body: "flat" }, fire_hydrant: { family: "reps", body: "flat" },
  cable_kickback: { family: "reps", body: "any" }, hip_abduction: { family: "reps", body: "any" },
  mountain_climber: { family: "none", body: "flat" }, jumping_jack: { family: "none", body: "up" },
  farmer_carry: { family: "none", body: "up" }, rowing_machine: { family: "none", body: "up" },
};
export const hasSetup = (key: string) => Object.hasOwn(SETUP, key);

/** Body parts the AI coach can point at for a fault it sees, and the landmarks to mark for each. */
export const PART_NAMES = ["head", "shoulders", "elbows", "wrists", "back", "hips", "knees", "feet"] as const;
export const PARTS: Record<(typeof PART_NAMES)[number], number[]> = {
  head: [0, 7, 8], shoulders: [11, 12], elbows: [13, 14], wrists: [15, 16], back: [11, 12, 23, 24], hips: [23, 24], knees: [25, 26], feet: [27, 28, 31, 32],
};

// MediaPipe landmarks to mark red for each fault.
const LEGS = [23, 24, 25, 26, 27, 28];
const SHINS = [25, 26, 27, 28];
const TORSO = [11, 12, 23, 24];
const HIP_LINE = [11, 12, 23, 24, 25, 26];
const BODY_LINE = [11, 12, 23, 24, 25, 26, 27, 28];
const ARMS = [11, 12, 13, 14, 15, 16];
const UPPER_ARMS = [11, 12, 13, 14];
const FEET = [25, 26, 27, 28, 31, 32];
const ALL = [...ARMS, ...LEGS];

type JointName = "knee" | "hip" | "elbow" | "shoulder" | "ankle";
// The joint each family moves through its range, and the landmarks to mark for it.
const MAIN: Partial<Record<Family, [JointName, number[]]>> = {
  squat: ["knee", LEGS], lunge: ["knee", LEGS], hinge: ["hip", HIP_LINE], bridge: ["hip", HIP_LINE], push: ["elbow", ARMS],
  press: ["elbow", ARMS], pull: ["elbow", ARMS], curl: ["elbow", ARMS], extend: ["elbow", ARMS], raise: ["shoulder", ARMS],
  legCurl: ["knee", LEGS], legExtension: ["knee", LEGS], calf: ["ankle", FEET], kneeRaise: ["hip", HIP_LINE],
};
const mainJoints = (f: Family) => MAIN[f]?.[1] ?? ALL;
const JOINTS: Record<Check, (f: Family) => number[]> = {
  depth: mainJoints, top: () => HIP_LINE, lockout: mainJoints, sag: () => BODY_LINE, pike: () => BODY_LINE, arch: () => HIP_LINE,
  lean: () => TORSO, knees: () => SHINS, flare: () => UPPER_ARMS, swing: () => HIP_LINE, drift: () => UPPER_ARMS,
  softKnees: () => LEGS, feetFar: () => SHINS, feetNear: () => SHINS, high: () => ARMS, half: mainJoints, fast: mainJoints, pause: mainJoints,
};

// Points off when every rep has the fault; a fault in some reps costs that share.
const WEIGHT: Record<Check, number> = {
  depth: 35, top: 35, lockout: 20, sag: 30, pike: 30, arch: 20, lean: 20, knees: 25, flare: 15, swing: 20, drift: 15,
  softKnees: 15, feetFar: 10, feetNear: 10, high: 10, half: 25, fast: 10, pause: 8,
};
// What each check looks at, for the coach's notes.
const WHAT: Record<Check, string> = {
  depth: "range of motion", top: "hip height at the top", lockout: "lockout", sag: "body line", pike: "body line", arch: "back arch",
  lean: "torso angle", knees: "knee tracking", flare: "elbow angle", swing: "body swing", drift: "elbow position",
  softKnees: "knee bend", feetFar: "foot position", feetNear: "foot position", high: "arm height", half: "half reps",
  fast: "tempo", pause: "pause at the top",
};

const ROWS = ["barbell_row", "db_row", "cable_row", "backpack_row", "table_row"];
/** What the member sees and hears for a fault: a few words, and one sentence on how to fix it. */
function words(check: Check, family: Family, key: string): [label: string, fix: string] {
  switch (check) {
    case "depth":
      if (family === "squat") return ["Not deep enough", key === "leg_press" ? "Lower the sled until your knees bend to about 90°." : "Sit lower, until your hips reach knee height."];
      if (family === "lunge") return ["Not low enough", "Lower until your back knee almost touches the floor."];
      if (family === "hinge") return ["Not hinging far enough", "Push your hips back further, back flat, until you feel a stretch in your hamstrings."];
      if (family === "push") return ["Not going low enough", key.includes("press") ? "Lower the weight to your chest, elbows bent to about 90°." : "Lower until your elbows bend to about 90°."];
      if (family === "press") return ["Not lowering far enough", "Bring the weight down to shoulder height on every rep."];
      if (family === "pull") {
        if (ROWS.includes(key)) return ["Not pulling far enough", "Pull until your elbows pass your body, then squeeze your shoulder blades."];
        if (key === "face_pull") return ["Not pulling far enough", "Pull the rope all the way to your face, elbows high."];
        return ["Not pulling far enough", "Pull until the bar reaches your upper chest."];
      }
      if (family === "curl") return ["Not curling all the way up", "Curl until your hands reach your shoulders."];
      if (family === "extend") return ["Not lowering far enough", "Lower the weight behind your head until your elbows bend past 90°."];
      if (family === "raise") return ["Arms not reaching shoulder height", "Raise your arms out until they're level with your shoulders."];
      if (family === "legCurl") return ["Not curling far enough", "Pull your heels all the way in toward your glutes."];
      if (family === "calf") return ["Not rising high enough", "Push up onto the balls of your feet as high as you can."];
      if (family === "kneeRaise") return ["Knees not high enough", "Bring your knees up to hip height or higher."];
      if (family === "bridge") return ["Not lowering all the way", "Lower your hips until they almost touch the floor, then drive all the way up."];
      return ["Not low enough", "Slide down until your thighs are level with the floor."]; // wall sit
    case "top":
      return ["Hips not all the way up", "Drive your hips up until your shoulders, hips and knees make one straight line, then squeeze your glutes."];
    case "lockout":
      if (family === "squat" || family === "hinge") return ["Not standing all the way up", "Finish every rep standing tall, hips and knees straight."];
      if (family === "press") return ["Not pressing all the way up", "Press until your arms are straight overhead."];
      if (family === "pull") return ["Arms not straightening", key === "pull_up" ? "Lower all the way down until your arms are straight." : "Let your arms straighten all the way between reps."];
      if (family === "curl") return ["Not lowering all the way", "Lower until your arms are almost straight before the next rep."];
      if (family === "legExtension") return ["Not straightening your legs", "Straighten your knees fully at the top and squeeze."];
      return ["Not straightening your arms", "Push all the way up until your arms are straight."];
    case "sag":
      return ["Hips sagging", "Squeeze your glutes and brace your belly so your body stays in one straight line."];
    case "pike":
      return ["Hips too high", "Lower your hips until your body makes one straight line."];
    case "arch":
      return ["Lower back arching at the top", "Stop when your body is straight: ribs down, and squeeze your glutes instead of arching."];
    case "lean":
      if (family === "press") return ["Leaning back", "Squeeze your glutes and keep your ribs down so you don't lean back."];
      if (family === "lunge") return ["Leaning too far forward", "Keep your chest up, shoulders over your hips."];
      return ["Chest dropping forward", "Keep your chest up and brace your belly as you sit down."];
    case "knees":
      return ["Knees caving in", "Push your knees out over your toes on the way down and up."];
    case "flare":
      return ["Elbows flaring out", "Tuck your elbows in to about 45° from your body."];
    case "swing":
      return ["Swinging your body", "Keep your body still and let the muscle do the work. Go lighter if you need to."];
    case "drift":
      return family === "curl" ? ["Elbows moving forward", "Keep your elbows pinned at your sides."] : ["Upper arms moving", "Keep your upper arms still: only your forearms move."];
    case "softKnees":
      return ["Bending your knees too much", "Keep just a soft bend in your knees and push your hips back, not down."];
    case "feetFar":
      return ["Feet too far away", "Move your feet closer, so your shins are straight up and down at the top."];
    case "feetNear":
      return ["Feet too close", "Move your feet a little further away, so your shins are straight up and down at the top."];
    case "high":
      return ["Raising too high", "Stop when your arms are level with your shoulders."];
    case "half":
      return ["Half rep", "Go through the full range on every rep, like your best one."];
    case "fast":
      return ["Too fast", "Slow down: about 2 seconds on the way down, 1 on the way up."];
    case "pause":
      return ["No pause at the top", family === "bridge" ? "Hold the top for a second and squeeze your glutes before you lower." : "Hold the top for a second before you lower."];
  }
}

const DEG = 180 / Math.PI;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r0 = Math.round;
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length ? s[s.length >> 1] : NaN;
};
const nums = (xs: (number | null)[]) => xs.filter((x): x is number => x != null);
export const clock = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor((ms % 60000) / 1000)).padStart(2, "0")}`;
/** Where in a list sorted by time (ms) the item nearest to t is. */
export function nearestAt(xs: { t: number }[], t: number): number {
  let [lo, hi] = [0, xs.length - 1];
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (xs[m].t < t) lo = m + 1;
    else hi = m;
  }
  return lo > 0 && t - xs[lo - 1].t < xs[lo].t - t ? lo - 1 : lo;
}

/** What a check's replay draws, small enough to upload: the pose in each frame (flat, rounded) and only the stills
 * shown at the moments to fix. */
export function forReplay<S extends { t: number }>(r: { track: TrackFrame[]; stills: S[]; report: { moments: { t: number }[] }; shots: { t: number }[] }) {
  const round = (n: number) => Math.round(n * 1000) / 1000;
  const at = [...r.report.moments, ...r.shots].map((m) => m.t);
  return {
    track: r.track.map(({ t, image }) => ({ t, image: image.map(({ x, y, visibility }) => ({ x: round(x), y: round(y), visibility: round(visibility ?? 1) })), world: [] })),
    stills: r.stills.length ? [...new Set(at.map((t) => nearestAt(r.stills, t)))].sort((a, b) => a - b).map((i) => r.stills[i]) : [],
  };
}

// Where each angle sits in jointAngles(), per side, and the landmarks it's measured at, for how well they're seen.
const ANGLE: Record<JointName, [number, number]> = { knee: [0, 1], hip: [2, 3], elbow: [4, 5], shoulder: [6, 7], ankle: [8, 9] };
const SEEN: Record<JointName, [number[], number[]]> = {
  knee: [[23, 25, 27], [24, 26, 28]], hip: [[11, 23, 25], [12, 24, 26]], elbow: [[11, 13, 15], [12, 14, 16]],
  shoulder: [[23, 11, 13], [24, 12, 14]], ankle: [[25, 27, 31], [26, 28, 32]],
};
const vis = (p?: Point) => (p ? (p.visibility ?? 1) : 0);

/** Averaged over 0.2 s around each frame, so the model's jitter doesn't read as a fault. */
function smooth(ts: number[], xs: (number | null)[]): (number | null)[] {
  return xs.map((_, i) => {
    let sum = 0;
    let n = 0;
    for (let k = i; k >= 0 && ts[i] - ts[k] <= 100; k--) {
      if (xs[k] != null) [sum, n] = [sum + xs[k]!, n + 1];
    }
    for (let k = i + 1; k < xs.length && ts[k] - ts[i] <= 100; k++) {
      if (xs[k] != null) [sum, n] = [sum + xs[k]!, n + 1];
    }
    return n ? sum / n : null;
  });
}

/** The torso's angle from upright, in degrees: 0 standing, 90 lying flat. sz: how much depth counts (0 in the picture). */
function tilt(lm: Point[], sx: number, sy: number, sz = 0): number | null {
  const d = (k: "x" | "y" | "z") => ((lm[11][k] ?? 0) + (lm[12][k] ?? 0) - (lm[23][k] ?? 0) - (lm[24][k] ?? 0)) / 2;
  const [dx, dy, dz] = [d("x") * sx, d("y") * sy, d("z") * sz];
  const len = Math.hypot(dx, dy, dz);
  return len ? Math.acos(clamp(-dy / len, -1, 1)) * DEG : null;
}

/**
 * How far b bends off the straight line from a to c in the picture, in degrees: positive with b above the line,
 * negative below it. From the side, lying or in a plank, that's hips arching or piking (+) or sagging (-).
 * Null for a steep line, where above and below mean nothing.
 */
export function offLine(a: Point, b: Point, c: Point, w: number, h: number): number | null {
  const [ax, ay, bx, by, cx, cy] = [a.x * w, a.y * h, b.x * w, b.y * h, c.x * w, c.y * h];
  if (Math.abs(cx - ax) < 0.5 * Math.abs(cy - ay)) return null;
  const [ux, uy, vx, vy] = [ax - bx, ay - by, cx - bx, cy - by];
  const len = Math.hypot(ux, uy) * Math.hypot(vx, vy);
  if (!len) return null;
  const bend = 180 - Math.acos(clamp((ux * vx + uy * vy) / len, -1, 1)) * DEG;
  const lineY = ay + ((bx - ax) / (cx - ax)) * (cy - ay); // the line's height where b is (picture y grows downwards)
  return by < lineY ? bend : -bend;
}

/** Knee spacing over ankle spacing, from the front. Null when the feet are too close together to judge. */
function kneeSpread(lm: Point[]): number | null {
  const ankles = Math.abs(lm[27].x - lm[28].x);
  return ankles > 0.5 * Math.abs(lm[23].x - lm[24].x) && ankles > 0.01 ? Math.abs(lm[25].x - lm[26].x) / ankles : null;
}

/** Measures a set of one exercise from the pose in each frame. size: the video's width and height in pixels. */
export function analyzeSet(key: string, frames: TrackFrame[], size: { width: number; height: number }): SetReport {
  const { family, body } = SETUP[key] ?? { family: "reps", body: "any" };
  const { width: w, height: h } = size;
  const track = frames.filter((f) => f.image.length >= 33 && f.world.length >= 33);
  const empty: SetReport = { measured: false, wrong: null, side: false, reps: [], count: 0, moments: [], score: null, best: null, bestClean: false, notes: ["Too little of the body was seen to measure."] };
  if (track.length < 10) return empty;
  const ts = track.map((f) => f.t);
  const at = (t: number) => nearestAt(track, t);
  // Filmed from the side: the shoulders line up toward the camera (in 3D) more than across the picture. A view from
  // further round makes the lines in the picture lie and moves the model's joints, so range limits get some slack.
  const side = median(track.map(({ world: w }) => Math.abs(w[11].x - w[12].x) / (Math.hypot(w[11].x - w[12].x, (w[11].z ?? 0) - (w[12].z ?? 0)) || 1))) < 0.4;
  const slack = side ? 0 : 10;

  // A different exercise: upright the whole video for one done lying down, or the other way round. The picture and the
  // 3D pose must agree, since a push-up filmed from the front looks upright in the picture alone.
  const tilts = smooth(ts, track.map((f) => tilt(f.image, w, h)));
  const both = track.flatMap((f, i) => {
    const t3 = tilt(f.world, 1, 1, 1);
    return tilts[i] != null && t3 != null ? [[tilts[i]!, t3]] : [];
  });
  const most = (ok: (t: number[]) => boolean) => both.length >= 20 && both.filter(ok).length >= 0.85 * both.length;
  const wrong =
    body === "flat" && most((t) => Math.max(...t) < 45) ? "You're upright the whole video, but this exercise is done lying down or on your hands."
    : body === "up" && most((t) => Math.min(...t) > 40) ? "You're lying down the whole video, but this exercise is done upright."
    : null;
  if (wrong) return { ...empty, wrong, side, notes: [] };

  const raw = track.map((f) => jointAngles(f.world)!);
  const series: Record<string, (number | null)[]> = {};
  for (const j of Object.keys(ANGLE) as JointName[]) {
    for (const s of [0, 1]) {
      series[j + s] = smooth(ts, raw.map((a, i) => (Math.min(...SEEN[j][s].map((k) => vis(track[i].image[k]))) >= 0.5 ? a[ANGLE[j][s]] * DEG : null)));
    }
  }
  // The side nearer the camera (seen better), for lines in the picture.
  const near = track.reduce((s, f) => s + [12, 24, 26, 28].reduce((a, k) => a + vis(f.image[k]) - vis(f.image[k - 1]), 0), 0) > 0 ? 1 : 0;
  const [S, H, K, A] = [11 + near, 23 + near, 25 + near, 27 + near];
  // Push-ups on the knees ("on your knees is fine") keep the line from shoulders to knees instead of ankles.
  const onKnees = key === "push_up" && median(nums(series[`knee${near}`])) < 130;
  const line = smooth(ts, track.map((f) => offLine(f.image[S], f.image[H], f.image[family === "bridge" || onKnees ? K : A], w, h)));

  /** A joint's lowest and highest angle over frames i0..i1 and where they are, on the side that moved more (or the
   * side that bent most). */
  const joint = (j: JointName, i0: number, i1: number, lowest = false) => {
    const out = [0, 1].flatMap((s) => {
      let [lo, hi] = [-1, -1];
      for (let i = i0; i <= i1; i++) {
        const x = series[j + s][i];
        if (x == null) continue;
        if (lo < 0 || x < series[j + s][lo]!) lo = i;
        if (hi < 0 || x > series[j + s][hi]!) hi = i;
      }
      if (lo < 0) return [];
      const [min, max] = [series[j + s][lo]!, series[j + s][hi]!];
      return [{ s, min, max, rom: max - min, lo, hi }];
    });
    if (out.length < 2) return out[0];
    return lowest ? (out[0].min <= out[1].min ? out[0] : out[1]) : out[0].rom >= out[1].rom ? out[0] : out[1];
  };
  const range = (xs: (number | null)[], i0: number, i1: number) => {
    const v = nums(xs.slice(i0, i1 + 1));
    return v.length ? { min: Math.min(...v), max: Math.max(...v), mid: median(v) } : null;
  };
  const peakIn = (xs: (number | null)[], i0: number, i1: number) => {
    let k = -1;
    for (let i = i0; i <= i1; i++) if (xs[i] != null && (k < 0 || xs[i]! > xs[k]!)) k = i;
    return k;
  };
  /** How long the series stayed within band of its peak at frame k: the pause at the top. */
  const held = (xs: (number | null)[], k: number, band: number) => {
    let [a, b] = [k, k];
    while (a > 0 && (xs[a - 1] ?? -Infinity) >= xs[k]! - band) a--;
    while (b < xs.length - 1 && (xs[b + 1] ?? -Infinity) >= xs[k]! - band) b++;
    return ts[b] - ts[a];
  };

  const ran = new Set<Check>();
  type Fault = { check: Check; t: number; detail: string; margin: number };
  // One rep's faults, from frames w0..w1: the rep and the rest on either side, so both of its ends are in, whichever
  // end the video starts at (segmentReps times a rep from 30% of the way out to 30% of the way back). margin: how far
  // past the limit, to find each fault's worst rep.
  function faultsOf(r: CountedRep, w0: number, w1: number): Fault[] {
    const out: Fault[] = [];
    const flag = (check: Check, bad: boolean, margin: number, detail: string, i: number) => {
      ran.add(check);
      if (bad) out.push({ check, t: ts[i], detail, margin });
    };
    const knee = joint("knee", w0, w1);
    const hip = joint("hip", w0, w1);
    const elbow = joint("elbow", w0, w1);
    const shoulder = joint("shoulder", w0, w1);
    const torso = range(tilts, w0, w1);
    const swing = torso ? torso.max - torso.min : 0;
    switch (family) {
      case "squat":
        if (knee) {
          flag("depth", knee.min > 110 + slack, knee.min - 110 - slack, `knees bent to ${r0(knee.min)}° at the bottom (aim for about 90°)`, knee.lo);
          if (key !== "leg_press") flag("lockout", knee.max < 150 - slack, 150 - slack - knee.max, `knees straightened only to ${r0(knee.max)}° at the top`, knee.hi);
          const lean = tilts[knee.lo];
          if (side && lean != null) flag("lean", lean > 65, lean - 65, `chest tipped ${r0(lean)}° forward at the bottom`, knee.lo);
          const [base, low] = [kneeSpread(track[knee.hi].image), kneeSpread(track[knee.lo].image)];
          if (!side && base && low) flag("knees", low / base < 0.8, 0.8 - low / base, `knees came in to ${r0((low / base) * 100)}% of their width standing`, knee.lo);
        }
        break;
      case "lunge": {
        const front = joint("knee", w0, w1, true);
        if (front) {
          flag("depth", front.min > 115 + slack, front.min - 115 - slack, `knees bent only to ${r0(front.min)}° (aim for about 90°)`, front.lo);
          const lean = tilts[front.lo];
          if (side && lean != null) flag("lean", lean > 50, lean - 50, `chest tipped ${r0(lean)}° forward at the bottom`, front.lo);
        }
        break;
      }
      case "hinge": {
        const rdl = key === "rdl" || key === "single_leg_rdl";
        if (hip) {
          if (rdl) flag("depth", hip.min > 125 + slack, hip.min - 125 - slack, `hips hinged only to ${r0(hip.min)}°`, hip.lo);
          flag("lockout", hip.max < 155 - slack, 155 - slack - hip.max, `hips straightened only to ${r0(hip.max)}° at the top`, hip.hi);
        }
        if (knee && rdl) flag("softKnees", knee.min < 130 - slack, 130 - slack - knee.min, `knees bent to ${r0(knee.min)}°`, knee.lo);
        break;
      }
      case "bridge": {
        // The model puts the hip a little low when lying, so a straight body reads up to about 25° short.
        const top = side ? peakIn(line, w0, w1) : -1;
        if (top >= 0) {
          const dev = line[top]!;
          flag("top", dev < -30, -30 - dev, `hips stopped ${r0(-dev)}° short of a straight line`, top);
          flag("arch", dev > 15, dev - 15, `hips pushed ${r0(dev)}° past a straight line`, top);
          // A bounce off the top stays near it for about 0.25 s.
          const pause = held(line, top, 6);
          flag("pause", pause < 350, (350 - pause) / 50, `held the top for ${(pause / 1000).toFixed(1)} s`, top);
        } else if (hip) {
          flag("top", hip.max < 145, 145 - hip.max, `hips opened only to ${r0(hip.max)}° (straight is about 175°)`, hip.hi);
        }
        const most = key === "hip_thrust" ? 35 : 22; // from the floor, a glute bridge has less room to move
        if (hip) flag("depth", hip.rom < most, most - hip.rom, `hips moved only ${r0(hip.rom)}° between bottom and top`, hip.lo);
        const k = top >= 0 ? top : hip?.hi;
        const kneeTop = k == null ? null : series[`knee${near}`][k];
        if (k != null && kneeTop != null) {
          flag("feetFar", kneeTop > 125, kneeTop - 125, `knees at ${r0(kneeTop)}° at the top (aim for about 90°)`, k);
          flag("feetNear", kneeTop < 65, 65 - kneeTop, `knees at ${r0(kneeTop)}° at the top (aim for about 90°)`, k);
        }
        break;
      }
      case "push":
        if (elbow) {
          // From further round the model bends elbows less than they are (a 90° push-up read 120° from the front side).
          const deep = 110 + (side ? 0 : 15);
          flag("depth", elbow.min > deep, elbow.min - deep, `elbows bent to ${r0(elbow.min)}° at the bottom (aim for about 90°)`, elbow.lo);
          flag("lockout", elbow.max < 140 - slack, 140 - slack - elbow.max, `arms straightened only to ${r0(elbow.max)}°`, elbow.hi);
          const l = key === "push_up" && side ? range(line, w0, w1) : null;
          if (l) {
            flag("sag", l.mid < -12, -12 - l.mid, `hips ${r0(-l.mid)}° below a straight line`, elbow.lo);
            flag("pike", l.mid > 15, l.mid - 15, `hips ${r0(l.mid)}° above a straight line`, elbow.lo);
          }
          const out = series[`shoulder${elbow.s}`][elbow.lo];
          if (!side && out != null && ["push_up", "bench_press", "db_bench_press"].includes(key)) {
            flag("flare", out > 90, out - 90, `elbows out at ${r0(out)}° from your body (aim for about 45°)`, elbow.lo);
          }
        }
        break;
      case "press":
        if (elbow) {
          flag("depth", elbow.min > 105 + slack, elbow.min - 105 - slack, `elbows bent only to ${r0(elbow.min)}° at the bottom`, elbow.lo);
          flag("lockout", elbow.max < 150 - slack, 150 - slack - elbow.max, `arms straightened only to ${r0(elbow.max)}° overhead`, elbow.hi);
          if (key === "overhead_press" && side && torso) flag("lean", torso.max > 20, torso.max - 20, `leaning back ${r0(torso.max)}°`, elbow.hi);
        }
        break;
      case "pull":
        if (elbow) {
          flag("depth", elbow.min > 105 + slack, elbow.min - 105 - slack, `elbows bent only to ${r0(elbow.min)}°`, elbow.lo);
          flag("lockout", elbow.max < 140 - slack, 140 - slack - elbow.max, `arms straightened only to ${r0(elbow.max)}°`, elbow.hi);
          if (side && ["barbell_row", "cable_row", "lat_pulldown", "db_row", "backpack_row"].includes(key)) {
            flag("swing", swing > 15, swing - 15, `torso swung ${r0(swing)}°`, elbow.lo);
          }
        }
        break;
      case "curl":
        if (elbow) {
          flag("depth", elbow.min > 70 + slack, elbow.min - 70 - slack, `elbows bent only to ${r0(elbow.min)}° at the top (aim for about 40°)`, elbow.lo);
          flag("lockout", elbow.max < 140 - slack, 140 - slack - elbow.max, `arms straightened only to ${r0(elbow.max)}°`, elbow.hi);
          if (side && key !== "towel_curl") flag("swing", swing > 12, swing - 12, `torso swung ${r0(swing)}°`, elbow.lo);
          if (shoulder) flag("drift", shoulder.rom > 30, shoulder.rom - 30, `elbows moved ${r0(shoulder.rom)}° away from your sides`, shoulder.hi);
        }
        break;
      case "extend":
        if (elbow) {
          flag("lockout", elbow.max < 145 - slack, 145 - slack - elbow.max, `arms straightened only to ${r0(elbow.max)}°`, elbow.hi);
          if (key === "overhead_triceps") flag("depth", elbow.min > 80 + slack, elbow.min - 80 - slack, `elbows bent only to ${r0(elbow.min)}°`, elbow.lo);
          if (shoulder) flag("drift", shoulder.rom > 25, shoulder.rom - 25, `upper arms moved ${r0(shoulder.rom)}°`, shoulder.hi);
        }
        break;
      case "raise":
        if (shoulder) {
          flag("depth", shoulder.max < 70, 70 - shoulder.max, `arms raised to ${r0(shoulder.max)}° (shoulder height is about 90°)`, shoulder.hi);
          flag("high", shoulder.max > 115, shoulder.max - 115, `arms raised to ${r0(shoulder.max)}°`, shoulder.hi);
          if (side) flag("swing", swing > 12, swing - 12, `torso swung ${r0(swing)}°`, shoulder.hi);
        }
        break;
      case "legCurl":
        if (knee) flag("depth", knee.min > 100 + slack, knee.min - 100 - slack, `knees bent only to ${r0(knee.min)}°`, knee.lo);
        break;
      case "legExtension":
        if (knee) flag("lockout", knee.max < 155 - slack, 155 - slack - knee.max, `knees straightened only to ${r0(knee.max)}°`, knee.hi);
        break;
      case "calf": {
        const ankle = joint("ankle", w0, w1);
        if (ankle) {
          flag("depth", ankle.rom < 12, 12 - ankle.rom, `heels rose only ${r0(ankle.rom)}°`, ankle.hi);
          const pause = held(series[`ankle${ankle.s}`], ankle.hi, 4);
          flag("pause", pause < 150, (150 - pause) / 50, `held the top for ${(pause / 1000).toFixed(1)} s`, ankle.hi);
        }
        break;
      }
      case "kneeRaise":
        if (hip) {
          flag("depth", hip.min > 110 + slack, hip.min - 110 - slack, `hips bent only to ${r0(hip.min)}°`, hip.lo);
          if (side) flag("swing", swing > 20, swing - 20, `body swung ${r0(swing)}°`, hip.lo);
        }
        break;
    }
    // From 30% out to 30% back is about 60% of a rep: under half a second there is under 0.8 s for the whole rep.
    if (key !== "kb_swing") flag("fast", r.end - r.start < 500, (500 - (r.end - r.start)) / 50, "the whole rep took under a second", at(r.far));
    return out;
  }
  const moment = (f: Fault, rep: number | null): Moment => {
    const [label, fix] = words(f.check, family, key);
    return { check: f.check, rep, t: f.t, label, fix, detail: f.detail, joints: JOINTS[f.check](family) };
  };
  const filmed = `filmed from the ${side ? "side" : "front or an angle"}`;

  // Holds: one long position, checked over the whole video.
  if (family === "plank" || family === "wallSit") {
    const faults: Fault[] = [];
    let share = 0;
    if (family === "plank" && side) {
      const v = nums(line);
      for (const [check, bad] of [["sag", (x: number) => x < -12], ["pike", (x: number) => x > 15]] as const) {
        ran.add(check);
        const off = v.filter(bad);
        if (off.length <= 0.3 * v.length) continue;
        const worst = line.reduce<number>((k, x, i) => (x != null && bad(x) && (k < 0 || Math.abs(x) > Math.abs(line[k]!)) ? i : k), -1);
        faults.push({ check, t: ts[worst], margin: 1, detail: `hips ${r0(Math.abs(median(off)))}° ${check === "sag" ? "below" : "above"} a straight line for ${r0((off.length / v.length) * 100)}% of the hold` });
        share = Math.max(share, off.length / v.length);
      }
    } else if (family === "wallSit") {
      const k = nums(series[`knee${near}`]);
      if (k.length) {
        ran.add("depth");
        if (median(k) > 110 + slack) {
          faults.push({ check: "depth", t: ts[track.length >> 1], margin: 1, detail: `knees at ${r0(median(k))}° (aim for about 90°)` });
          share = 0.5;
        }
      }
    }
    const measured = ran.size > 0;
    const moments = faults.map((f) => moment(f, 0));
    const seconds = r0((ts[ts.length - 1] - ts[0]) / 1000);
    return {
      ...empty, measured, side, moments, score: measured ? r0(100 - 70 * share) : null,
      notes: [
        `A ${seconds} s hold, ${filmed}.`,
        ...moments.map((m) => `${m.label}: ${m.detail}, worst at ${clock(m.t)}.`),
        measured ? (moments.length ? "" : "Body position measured right for the whole hold.") : "Not filmed from the side, so the body line couldn't be measured.",
      ].filter(Boolean),
    };
  }

  const timed = family === "none";
  const moves = segmentReps(track.map((f, i) => ({ t: f.t, v: raw[i] })));
  const full = moves.reps;
  // A half move in the first or last 1.5 s is the video starting or ending mid-rep, not a half rep.
  const partial = moves.partial.filter((r) => r.start > ts[0] + 1500 && r.end < ts[ts.length - 1] - 1500);
  const all = [...full.map((r, i) => ({ r, n: i + 1 as number | null })), ...(timed ? [] : partial.map((r) => ({ r, n: null })))].sort((a, b) => a.r.start - b.r.start);
  const reps: RepReport[] = [];
  const faults: { f: Fault; rep: number | null }[] = [];
  all.forEach(({ r, n }, k) => {
    // The rest before and after a rep, up to a second each way, is where it starts and ends.
    const w0 = at(Math.max(all[k - 1]?.r.end ?? ts[0], r.start - 1000));
    const w1 = at(Math.min(all[k + 1]?.r.start ?? ts[ts.length - 1], r.end + 1000));
    let fs: Fault[] = [];
    if (n == null) {
      ran.add("half");
      fs = [{ check: "half", t: r.far, margin: 1, detail: `turned back about half way, at ${clock(r.far)}` }];
    } else if (!timed) fs = faultsOf(r, w0, w1);
    fs.forEach((f) => faults.push({ f, rep: n }));
    reps.push({ ...r, n, faults: fs.map((f) => moment(f, n)) });
  });
  const total = all.length;
  // Scored from measurements when a form check ran; tempo and half reps alone say too little.
  const measured = [...ran].some((c) => c !== "fast" && c !== "half");

  // The worst rep of each fault becomes its moment; the score loses each fault's weight times its share of reps.
  const byCheck = new Map<Check, { f: Fault; rep: number | null; count: number }>();
  for (const x of faults) {
    const had = byCheck.get(x.f.check);
    byCheck.set(x.f.check, { ...(had && had.f.margin >= x.f.margin ? had : x), count: (had?.count ?? 0) + 1 });
  }
  const cost = (c: Check) => (WEIGHT[c] * byCheck.get(c)!.count) / total;
  const order = [...byCheck.keys()].sort((a, b) => cost(b) - cost(a));
  const moments = order.map((c) => moment(byCheck.get(c)!.f, byCheck.get(c)!.rep));
  const score = measured ? r0(clamp(100 - order.reduce((s, c) => s + cost(c), 0), 10, 100)) : null;

  // The best rep: the fewest faults, then the most range.
  const main = MAIN[family]?.[0];
  const rom = (r: RepReport) => (main ? (joint(main, at(r.start), at(r.end))?.rom ?? 0) : 0);
  let best: number | null = null;
  reps.forEach((r, i) => {
    if (r.n == null) return;
    const b = best == null ? null : reps[best];
    if (!b || r.faults.length < b.faults.length || (r.faults.length === b.faults.length && rom(r) > rom(b))) best = i;
  });
  const bestClean = best != null && reps[best].faults.length === 0;

  const list = (ns: number[]) => (ns.length > 1 ? `reps ${ns.slice(0, -1).join(", ")} and ${ns[ns.length - 1]}` : `rep ${ns[0]}`);
  const fine = [...new Set([...ran].filter((c) => !byCheck.has(c)).map((c) => WHAT[c]))];
  const notes = total
    ? [
        `${full.length} full rep${full.length === 1 ? "" : "s"}${partial.length && !timed ? `, plus ${partial.length} half rep${partial.length === 1 ? "" : "s"}` : ""}, ${filmed}.`,
        ...order.map((c) => {
          const { f, count } = byCheck.get(c)!;
          const ns = reps.filter((r) => r.n != null && r.faults.some((m) => m.check === c)).map((r) => r.n!);
          return `${words(c, family, key)[0]} on ${c === "half" ? `${count} move${count === 1 ? "" : "s"}` : list(ns)}: ${f.detail}, worst at ${clock(f.t)}.`;
        }),
        ...(fine.length ? [`Measured and fine: ${fine.join(", ")}.`] : []),
        ...(measured ? [] : [timed || family === "reps" ? "Form in this exercise is judged from the pictures." : "The joints weren't seen clearly enough to measure form."]),
        ...(side || !measured ? [] : ["Not filmed from the side, so back and hip lines couldn't be measured."]),
      ]
    : ["No full reps found in the video."];
  return { measured, wrong: null, side, reps, count: full.length, moments, score, best, bestClean, notes };
}
