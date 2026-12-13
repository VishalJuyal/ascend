// Squat maths for the 30-second check. Pure (no DOM), so tests can feed it synthetic poses.
//
// Camera: facing the phone straight on. From the front, depth is hip height against knee height
// and knee caving is knee spacing against ankle spacing, both plain 2D. Torso lean points at the
// camera, so it comes from MediaPipe's 3D world landmarks, measured against the user's own standing.
// Side-on (common in uploaded videos) depth reads the same way from the near leg; only the knee check is lost.

/** A landmark as MediaPipe gives it: x and y normalised to the image (y down), visibility 0 to 1. */
export type Point = { x: number; y: number; z?: number; visibility?: number; presence?: number };
/** One video frame: image landmarks, plus world landmarks (metres, hip-centred) when available. */
export type PoseFrame = { image: Point[]; world?: Point[] };
/** The part of the image that is on screen, normalised. */
export type Bounds = { x0: number; y0: number; x1: number; y1: number };
export type Framing = "ok" | "none" | "feet" | "head" | "side" | "turn";
export type Cue = { text: string; tone: "good" | "fix" };
export type LiveState = { reps: number; cue: Cue | null; framing: Framing; faults: { knees: boolean; torso: boolean } };

export type Rep = {
  start: number; // ms, when the thighs left the standing zone
  bottom: number;
  end: number;
  depth: number; // deepest thigh angle from vertical in degrees: 90 = thighs level with the floor
  knees: number | null; // narrowest knee spacing against standing: 1 = same, under 0.88 = caving in
  lean: number | null; // most torso lean against standing, degrees
};
export type Stat = { score: number | null; verdict: string; detail: string };
export type SquatResult = {
  reps: number;
  shortReps: number; // went down but stopped short, so not counted
  score: number; // form score, 0 to 100
  seconds: number;
  depth: Stat;
  knees: Stat;
  torso: Stat;
  tempo: Stat;
  tips: string[];
  repLog: Rep[];
};

type Vec = [number, number, number];

// Thigh angles, degrees
const UP = 30; // below this you are standing (bottom of the hysteresis band)
const DOWN = 60; // past this a rep is under way: a half squat (top of the band)
const DEEP = 85; // hips about level with the knees
const SHORT = 40; // a dip that turns back between this and DOWN stopped short
const LOW = 45; // knees and torso are judged below this, where faults show
const STANDING = 20; // frames above this set the standing baselines
const CAVE = 0.88; // knee spacing under this share of standing = caving in
const LEAN = 40; // degrees of torso lean past standing = chest dropping (MediaPipe's depth reads lean low)
const MIN_REP_MS = 500; // quicker excursions are jitter
const FAST_MS = 800;
const MAX_GAP_MS = 1000; // lose the body longer than this and the rep in progress is dropped
const TAU_MS = 70; // smoothing time constant
const CUE_HOLD_MS = 1200;
const CUE_TTL_MS = 2500;
const DEG = 180 / Math.PI;

export const FRAMING_TIP: Record<Framing, string> = {
  ok: "Hold still",
  none: "Step into the frame",
  feet: "Step back so your feet are in view",
  head: "Step back so your head is in view",
  side: "Move to the middle",
  turn: "Face the phone",
};

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
const seen = (p?: Point) => !!p && (p.visibility ?? 1) >= 0.5 && (p.presence ?? 1) >= 0.5;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Is the whole body (shoulders to ankles) on screen and facing the camera? */
export function framing(frame: PoseFrame | null | undefined, b: Bounds = { x0: 0, y0: 0, x1: 1, y1: 1 }): Framing {
  const lm = frame?.image;
  if (!lm || lm.length < 29) return "none";
  const keys = [11, 12, 23, 24, 25, 26, 27, 28];
  const inX = (p: Point) => p.x >= b.x0 && p.x <= b.x1;
  const ok = (i: number) => seen(lm[i]) && inX(lm[i]) && lm[i].y >= b.y0 && lm[i].y <= b.y1;
  if (keys.filter(ok).length < 4) return "none";
  if (keys.some((i) => seen(lm[i]) && !inX(lm[i]))) return "side";
  // Side-on, the far leg and shoulder hide behind the near ones, so one of each is enough.
  const turned = sideOn(frame.world);
  if ([[25, 27], [26, 28]].filter((leg) => leg.every(ok)).length < (turned ? 1 : 2)) return "feet";
  if ([11, 12].filter(ok).length < (turned ? 1 : 2)) return "head";
  return turned ? "turn" : "ok";
}

/**
 * Turned more than about 50° from the camera: the shoulders look narrow against the torso. In world space
 * (metres) they span about 0.7 of mid-shoulder to mid-hip front-on and under 0.4 side-on. Depth (z) is too
 * noisy to tell: in a real side-on video it read only twice the shoulder width at the bottom of each rep.
 */
function sideOn(w?: Point[]): boolean {
  if (!w || w.length < 25) return false;
  const torso = Math.hypot((w[11].x + w[12].x - w[23].x - w[24].x) / 2, (w[11].y + w[12].y - w[23].y - w[24].y) / 2);
  return Math.abs(w[11].x - w[12].x) < 0.45 * torso;
}

/** The whole body is on screen. Turned side-on still counts reps; only the knee check needs the front. */
export const inView = (f: Framing) => f === "ok" || f === "turn";

/** Thigh height over shin height, both legs averaged. Falls to 0 as the hips reach knee height. */
function thighRatio(lm: Point[]): number | null {
  const rs: number[] = [];
  for (const [hip, knee, ankle] of [[lm[23], lm[25], lm[27]], [lm[24], lm[26], lm[28]]]) {
    if (seen(hip) && seen(knee) && seen(ankle) && ankle.y - knee.y > 0.01) rs.push((knee.y - hip.y) / (ankle.y - knee.y));
  }
  return rs.length ? mean(rs) : null;
}

/** Knee spacing over ankle spacing. Null when the feet are too close together to judge. */
function kneeSpread(lm: Point[]): number | null {
  const ankles = Math.abs(lm[27].x - lm[28].x);
  return ankles > 0.5 * Math.abs(lm[23].x - lm[24].x) ? Math.abs(lm[25].x - lm[26].x) / ankles : null;
}

/** Mid-hip to mid-shoulder in world space. */
function torso(w?: Point[]): Vec | null {
  if (!w || ![11, 12, 23, 24].every((i) => seen(w[i]))) return null;
  const [ls, rs, lh, rh] = [w[11], w[12], w[23], w[24]];
  return [
    (ls.x + rs.x - lh.x - rh.x) / 2,
    (ls.y + rs.y - lh.y - rh.y) / 2,
    ((ls.z ?? 0) + (rs.z ?? 0) - (lh.z ?? 0) - (rh.z ?? 0)) / 2,
  ];
}

function angleBetween(u: Vec, v: Vec): number {
  const len = Math.hypot(...u) * Math.hypot(...v);
  return len ? Math.acos(clamp((u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / len, -1, 1)) * DEG : 0;
}

function insertSorted(xs: number[], v: number) {
  let lo = 0;
  let hi = xs.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (xs[m] < v) lo = m + 1;
    else hi = m;
  }
  xs.splice(lo, 0, v);
}

/**
 * Feed it frames in order (null when no pose was found). Frames before start() only calibrate the
 * standing baselines (the countdown, while the user stands still). After it, counts reps with a
 * standing/bottom state machine, measures each rep and keeps one live cue at a time.
 * recorded: an uploaded video, filmed from any side, so nobody is asked to face the phone.
 */
export function createSquatAnalyzer({ recorded = false } = {}) {
  const ratios: number[] = []; // every thigh ratio, sorted: the 90th percentile is "standing"
  const spreads: number[] = []; // knee spreads while standing, sorted
  const upright: Vec = [0, 0, 0]; // sum of standing torso directions
  const reps: Rep[] = [];
  let shortReps = 0;
  let state: "idle" | "up" | "down" = "idle"; // idle: wait to see standing before counting
  let rep: Rep | null = null;
  let angle = 0; // smoothed thigh angle
  let spread: number | null = null;
  let lean: number | null = null;
  let lastGood = -Infinity;
  let started: number | null = null; // frames before start() only calibrate
  let last = 0;
  let leftStanding = 0; // when the current dip began
  let dip = 0; // deepest point of a dip that hasn't become a rep
  let cue: (Cue & { rank: number; at: number }) | null = null;

  // Higher rank interrupts; otherwise a cue stays up long enough to read.
  function say(text: string, tone: Cue["tone"], rank: number, t: number) {
    if (cue?.text === text) cue.at = t;
    else if (!cue || rank > cue.rank || t - cue.at >= CUE_HOLD_MS) cue = { text, tone, rank, at: t };
  }

  function push(frame: PoseFrame | null, t: number, bounds?: Bounds): LiveState {
    last = t;
    const counting = started != null;
    const faults = { knees: false, torso: false };
    const fr = framing(frame, bounds);
    const ratio = frame && inView(fr) ? thighRatio(frame.image) : null;

    if (frame && ratio != null) {
      const gap = t - lastGood;
      lastGood = t;
      if (gap > MAX_GAP_MS) {
        state = "idle";
        rep = null;
      }
      insertSorted(ratios, ratio);
      const base = ratios[Math.floor((ratios.length - 1) * 0.9)];
      const k = gap > 250 ? 1 : 1 - Math.exp(-gap / TAU_MS);
      const ease = (prev: number | null, v: number | null) => (v == null ? null : prev == null ? v : prev + (v - prev) * k);
      angle += (Math.acos(clamp(ratio / base, -1, 1)) * DEG - angle) * k;
      spread = ease(spread, fr === "ok" ? kneeSpread(frame.image) : null);
      const dir = torso(frame.world);
      const tilt = dir && upright.some(Boolean) ? angleBetween(dir, upright) : null;
      // The limits are set front-on, where MediaPipe's depth reads lean low (a real 50° shows as about 28°).
      // Side-on shows it true, so it's converted to that scale.
      lean = ease(lean, tilt != null && fr === "turn" ? Math.atan(0.45 * Math.tan(Math.min(tilt, 89) / DEG)) * DEG : tilt);
      if (angle < STANDING) {
        if (spread != null) insertSorted(spreads, spread);
        if (dir) dir.forEach((c, i) => (upright[i] += c));
      }
      const knees = spread != null && spreads.length ? spread / spreads[spreads.length >> 1] : null;

      if (!counting) {
        // calibrating
      } else if (state === "idle") {
        if (angle < UP) {
          state = "up";
          leftStanding = t;
          dip = 0;
        }
      } else if (state === "up") {
        if (angle < UP) {
          if (dip >= SHORT) {
            shortReps++;
            say("Go a bit lower", "fix", 2, t);
          }
          leftStanding = t;
          dip = 0;
        } else if (angle > DOWN) {
          state = "down";
          rep = { start: leftStanding, bottom: t, end: t, depth: angle, knees: null, lean: null };
        } else dip = Math.max(dip, angle);
      } else if (rep) {
        if (angle > rep.depth) {
          rep.depth = angle;
          rep.bottom = t;
        }
        if (angle > LOW) {
          if (knees != null) rep.knees = Math.min(rep.knees ?? Infinity, knees);
          if (lean != null) rep.lean = Math.max(rep.lean ?? 0, lean);
          faults.knees = knees != null && knees < CAVE;
          faults.torso = lean != null && lean > LEAN;
          if (faults.knees) say("Knees out", "fix", 2, t);
          else if (faults.torso) say("Chest up", "fix", 2, t);
        }
        if (angle < UP) {
          rep.end = t;
          const ms = rep.end - rep.start;
          if (ms >= MIN_REP_MS) {
            reps.push(rep);
            if (rep.depth < DEEP) say("Go a bit lower", "fix", 2, t);
            else if (ms < FAST_MS) say("Slow it down", "fix", 2, t);
            else if ((rep.knees ?? 1) >= CAVE && (rep.lean ?? 0) <= LEAN) say("Nice one", "good", 1, t);
          }
          state = "up";
          rep = null;
          leftStanding = t;
          dip = 0;
        }
      }
      if (counting && fr === "turn" && !recorded) say(FRAMING_TIP.turn, "fix", 1, t);
    } else if (counting && !inView(fr) && t - lastGood > 400) say(FRAMING_TIP[fr], "fix", 3, t);

    if (cue && t - cue.at > CUE_TTL_MS) cue = null;
    return { reps: reps.length, cue: cue && { text: cue.text, tone: cue.tone }, framing: fr, faults };
  }

  return {
    push,
    start(t: number) {
      started = t;
      state = "idle";
      rep = null;
      say("Go", "good", 0, t);
    },
    result: (): SquatResult => summarize(reps, shortReps, started == null ? 0 : (last - started) / 1000),
  };
}

export type SquatAnalyzer = ReturnType<typeof createSquatAnalyzer>;

/** Form score out of 100 and two or three coach tips for a finished set. */
export function summarize(reps: Rep[], shortReps = 0, seconds = 30): SquatResult {
  const n = reps.length;
  const of = (k: number, total: number) => `${k} of ${plural(total, "rep")}`;

  // Short reps score zero depth: stopping short costs points even though they didn't count.
  const deep = reps.filter((r) => r.depth >= DEEP).length;
  const depthScore = n + shortReps ? reps.reduce((a, r) => a + clamp((r.depth - DOWN) / (DEEP - DOWN)), 0) / (n + shortReps) : null;
  const avgDepth = n ? mean(reps.map((r) => r.depth)) : 0;

  const kneeVals = reps.flatMap((r) => (r.knees == null ? [] : [r.knees]));
  const caved = kneeVals.filter((v) => v < CAVE).length;
  const kneeScore = kneeVals.length ? mean(kneeVals.map((v) => clamp((v - 0.72) / 0.2))) : null;

  const leanVals = reps.flatMap((r) => (r.lean == null ? [] : [r.lean]));
  const leaned = leanVals.filter((v) => v > LEAN).length;
  const torsoScore = leanVals.length ? mean(leanVals.map((v) => clamp((50 - v) / 20))) : null;

  const secs = reps.map((r) => (r.end - r.start) / 1000);
  const avgSecs = n ? mean(secs) : 0;
  const pace = n ? clamp((avgSecs - 0.6) / 0.6) : null;
  const variation = n >= 3 ? Math.sqrt(mean(secs.map((s) => (s - avgSecs) ** 2))) / avgSecs : null;
  const steady = variation == null ? null : clamp(1 - (variation - 0.15) / 0.35);
  const tempoScore = pace == null ? null : steady == null ? pace : (pace + steady) / 2;

  // Weighted mean of whatever could be measured.
  let total = 0;
  let weight = 0;
  for (const [s, w] of [[depthScore, 0.35], [kneeScore, 0.25], [torsoScore, 0.2], [tempoScore, 0.2]] as const) {
    if (s == null) continue;
    total += s * w;
    weight += w;
  }
  const score = n ? Math.round((100 * total) / weight) : 0;

  const mostly = (k: number, total: number) => k / total <= 0.3;
  const depth: Stat = {
    score: depthScore,
    verdict: !n ? "No full reps" : avgDepth >= 95 ? "Deep" : avgDepth >= DEEP ? "Good depth" : avgDepth >= 72 ? "Almost there" : "Shallow",
    detail: n
      ? `Hips reached knee height on ${of(deep, n)}${shortReps ? `, ${shortReps} more stopped short` : ""}`
      : shortReps
        ? `${plural(shortReps, "rep")} stopped short of counting`
        : "No reps to judge",
  };
  const knees: Stat = {
    score: kneeScore,
    verdict: !kneeVals.length ? "Couldn't tell" : !caved ? "Tracking well" : mostly(caved, kneeVals.length) ? "Mostly steady" : "Caving in",
    detail: !kneeVals.length
      ? "Stand with feet hip-width apart so your knees are clear"
      : caved
        ? `Caved in on ${of(caved, kneeVals.length)}`
        : "Stayed in line with your feet",
  };
  const torsoStat: Stat = {
    score: torsoScore,
    verdict: !leanVals.length ? "Couldn't tell" : !leaned ? "Upright" : mostly(leaned, leanVals.length) ? "Mostly upright" : "Leaning forward",
    detail: !leanVals.length ? "No reps to judge" : leaned ? `Chest dropped on ${of(leaned, leanVals.length)}` : "Chest stayed up",
  };
  const tempo: Stat = {
    score: tempoScore,
    verdict: !n ? "No full reps" : avgSecs < 0.9 ? "Fast" : steady != null && steady < 0.5 ? "Uneven" : "Steady",
    detail: n ? `Down and up in ${avgSecs.toFixed(1)} s on average` : "No reps to judge",
  };

  return { reps: n, shortReps, score, seconds: Math.round(seconds), depth, knees, torso: torsoStat, tempo, tips: coach(), repLog: reps };

  function coach(): string[] {
    if (!n)
      return [
        shortReps
          ? `${plural(shortReps, "rep")} stopped short, so none counted. Squat until your hips are level with your knees, then stand all the way up.`
          : "No full squats this time. Squat until your hips are level with your knees, then stand all the way up. That's one rep.",
        "Stand 2 to 3 metres back, face the phone and keep your whole body in view. Good light helps the camera see you.",
      ];
    const fixes = [
      {
        loss: 0.35 * (1 - (depthScore ?? 1)),
        text: `Sink a little lower.${shortReps ? ` ${plural(shortReps, "rep")} stopped short and didn't count.` : ""} Aim for hips level with your knees; squatting down to a low chair helps you find the spot.`,
      },
      {
        loss: 0.25 * (1 - (kneeScore ?? 1)),
        text: `Your knees drifted in ${caved ? `on ${plural(caved, "rep")}` : "a little at the bottom"}. Push them out over your little toes as you stand, like you're spreading the floor apart.`,
      },
      {
        loss: 0.2 * (1 - (torsoScore ?? 1)),
        text: `Your chest ${leaned ? "dropped" : "tipped"} forward at the bottom. Keep it proud and your eyes ahead; reaching your arms out in front helps you balance.`,
      },
      {
        loss: 0.2 * (1 - (tempoScore ?? 1)),
        text:
          (pace ?? 1) <= (steady ?? 1)
            ? "You were moving fast. Try two seconds down and one up; control builds more strength than speed."
            : "Your pace changed a lot from rep to rep. Find a steady rhythm and make every rep look the same.",
      },
    ];
    const tips = fixes.filter((f) => f.loss >= 0.02).sort((a, b) => b.loss - a.loss).slice(0, 3).map((f) => f.text);
    const strength = [
      (depthScore ?? 0) >= 0.9 && `Great depth: your hips reached knee height on ${of(deep, n)}.`,
      (kneeScore ?? 0) >= 0.9 && "Your knees stayed in line with your feet. Keep that.",
      (torsoScore ?? 0) >= 0.9 && "Your chest stayed up the whole way down.",
    ].find(Boolean);
    if (tips.length < 2 && strength) tips.push(strength);
    if (tips.length < 2) tips.push("Ready for more? Pause for two seconds at the bottom of each rep, or take three seconds on the way down.");
    return tips;
  }
}
