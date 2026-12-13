// Gym workouts: a fixed weekly split for each number of training days, with sets and reps set by goal.
// Kept in code, not written by the AI, so every exercise has a checked technique video and every week trains
// every main muscle (workouts.test.ts checks that).
import type { Goal } from "./numbers";

export const WORKOUT_DAYS = [3, 4, 5, 6, 7] as const;

export const MAIN_MUSCLES = ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Quads", "Hamstrings", "Glutes", "Calves", "Core"] as const;
type Muscle = (typeof MAIN_MUSCLES)[number] | "Forearms" | "Heart" | "Whole body";

type Kind = "main" | "accessory";
type Ex = { name: string; muscles: Muscle[]; video: string; kind?: Kind; dose?: string }; // video: YouTube id

// Main lifts get heavier, lower-rep sets. A fixed dose (holds, carries, cardio) is the same for every goal.
const EX = {
  bench_press: { name: "Barbell bench press", muscles: ["Chest", "Triceps", "Shoulders"], kind: "main", video: "rT7DgCr-3pg" },
  incline_db_press: { name: "Incline dumbbell press", muscles: ["Chest", "Shoulders", "Triceps"], video: "8iPEnn-ltC8" },
  db_bench_press: { name: "Dumbbell bench press", muscles: ["Chest", "Triceps"], video: "VmB1G1K7v94" },
  db_shoulder_press: { name: "Seated dumbbell shoulder press", muscles: ["Shoulders", "Triceps"], video: "qEwKCR5JCog" },
  overhead_press: { name: "Barbell overhead press", muscles: ["Shoulders", "Triceps", "Core"], kind: "main", video: "2yjwXTZQDDI" },
  lateral_raise: { name: "Lateral raise", muscles: ["Shoulders"], video: "3VcKaXpzqRo" },
  triceps_pushdown: { name: "Cable triceps pushdown", muscles: ["Triceps"], video: "2-LAMcpzODU" },
  overhead_triceps: { name: "Overhead triceps extension", muscles: ["Triceps"], video: "YbX7Wd8jQ-Q" },
  lat_pulldown: { name: "Lat pulldown", muscles: ["Back", "Biceps"], video: "CAwf7n6Luuc" },
  pull_up: { name: "Pull-up (assisted is fine)", muscles: ["Back", "Biceps"], dose: "3 sets, stop 1–2 reps before you fail", video: "eGo4IYlbE5g" },
  barbell_row: { name: "Barbell row", muscles: ["Back", "Biceps"], kind: "main", video: "G8l_8chR5BE" },
  db_row: { name: "One-arm dumbbell row", muscles: ["Back", "Biceps"], video: "pYcpY20QaE8" },
  cable_row: { name: "Seated cable row", muscles: ["Back", "Biceps"], video: "GZbfZ033f74" },
  face_pull: { name: "Face pull", muscles: ["Shoulders", "Back"], video: "rep-qVOkqgk" },
  biceps_curl: { name: "Dumbbell curl", muscles: ["Biceps"], video: "ykJmrZ5v0Oo" },
  hammer_curl: { name: "Hammer curl", muscles: ["Biceps", "Forearms"], video: "zC3nLlEvin4" },
  back_squat: { name: "Barbell back squat", muscles: ["Quads", "Glutes"], kind: "main", video: "7v_V6xiA_AA" },
  goblet_squat: { name: "Goblet squat", muscles: ["Quads", "Glutes", "Core"], video: "MeIiIdhvXT4" },
  rdl: { name: "Romanian deadlift", muscles: ["Hamstrings", "Glutes"], kind: "main", video: "JCXUYuzwNrM" },
  deadlift: { name: "Deadlift", muscles: ["Hamstrings", "Glutes", "Back"], kind: "main", video: "VGZrATR1O4E" },
  leg_press: { name: "Leg press", muscles: ["Quads", "Glutes"], video: "oujca3_Shgw" },
  walking_lunge: { name: "Walking lunge", muscles: ["Quads", "Glutes"], dose: "3 × 10 steps each leg", video: "Pbmj6xPo-Hw" },
  split_squat: { name: "Bulgarian split squat", muscles: ["Quads", "Glutes"], dose: "3 × 8–10 each leg", video: "2C-uNgKwPLE" },
  leg_curl: { name: "Leg curl", muscles: ["Hamstrings"], video: "ELOCsoDSmrg" },
  leg_extension: { name: "Leg extension", muscles: ["Quads"], video: "YyvSfVjQeL0" },
  hip_thrust: { name: "Hip thrust", muscles: ["Glutes", "Hamstrings"], video: "pBH7pKHn-dI" },
  calf_raise: { name: "Standing calf raise", muscles: ["Calves"], dose: "3 × 12–15", video: "3UWi44yN-wM" },
  plank: { name: "Plank", muscles: ["Core"], dose: "3 × 30–45 s", video: "pSHjTRCQxIw" },
  hanging_knee_raise: { name: "Hanging knee raise", muscles: ["Core"], dose: "3 × 10–15", video: "X-ACS9vpRyU" },
  dead_bug: { name: "Dead bug", muscles: ["Core"], dose: "3 × 8 each side", video: "GbSC02oU3To" },
  kb_swing: { name: "Kettlebell swing", muscles: ["Glutes", "Hamstrings", "Heart"], dose: "4 × 15", video: "LBhaLLc153A" },
  farmer_carry: { name: "Farmer's carry", muscles: ["Forearms", "Core"], dose: "4 × 30 m", video: "Fkzk_RqlYig" },
  rowing_machine: { name: "Rowing machine", muscles: ["Heart", "Back", "Quads"], dose: "10 min: 1 min hard, 1 min easy", video: "4zWu1yuJ0_g" },
  mobility: { name: "Full-body stretch", muscles: ["Whole body"], dose: "10 min, follow along", video: "yLDAHd_C7G0" },
} satisfies Record<string, Ex>;
type ExKey = keyof typeof EX;

const DOSE: Record<Goal, Record<Kind, string>> = {
  gain: { main: "4 × 6–8 · rest 2–3 min", accessory: "3 × 8–12 · rest 90 s" },
  lean: { main: "3 × 8–10 · rest 2 min", accessory: "3 × 10–12 · rest 75 s" },
  lose: { main: "3 × 10–12 · rest 90 s", accessory: "3 × 12–15 · rest 60 s" },
};

type Day = { title: string; short: string; focus: string; minutes: number; items: ExKey[] };
const DAYS = {
  // 3 days: every session is the whole body (legs, chest, back, shoulders, arms, core).
  full_a: { title: "Full body A", short: "Full A", focus: "Legs, chest, back, shoulders, biceps and core", minutes: 60, items: ["goblet_squat", "rdl", "db_bench_press", "lat_pulldown", "lateral_raise", "biceps_curl", "plank"] },
  full_b: { title: "Full body B", short: "Full B", focus: "Legs, chest, back, shoulders, triceps and calves", minutes: 60, items: ["leg_press", "leg_curl", "incline_db_press", "cable_row", "db_shoulder_press", "triceps_pushdown", "calf_raise"] },
  full_c: { title: "Full body C", short: "Full C", focus: "Legs, chest, back, shoulders, biceps and core", minutes: 60, items: ["deadlift", "walking_lunge", "bench_press", "db_row", "face_pull", "hammer_curl", "hanging_knee_raise"] },
  // 4 days: upper and lower, twice each.
  upper_a: { title: "Upper A", short: "Upper", focus: "Chest, back, shoulders, biceps and triceps", minutes: 55, items: ["bench_press", "barbell_row", "db_shoulder_press", "lat_pulldown", "triceps_pushdown", "biceps_curl"] },
  lower_a: { title: "Lower A", short: "Lower", focus: "Quads, hamstrings, glutes, calves and core", minutes: 55, items: ["back_squat", "rdl", "walking_lunge", "leg_curl", "calf_raise", "plank"] },
  upper_b: { title: "Upper B", short: "Upper", focus: "Shoulders, back, chest, biceps and triceps", minutes: 60, items: ["overhead_press", "pull_up", "incline_db_press", "cable_row", "lateral_raise", "hammer_curl", "overhead_triceps"] },
  lower_b: { title: "Lower B", short: "Lower", focus: "Hamstrings, glutes, quads, calves and core", minutes: 55, items: ["deadlift", "leg_press", "split_squat", "hip_thrust", "calf_raise", "hanging_knee_raise"] },
  // 5 to 7 days: push, pull and legs, then more.
  push: { title: "Push", short: "Push", focus: "Chest, shoulders and triceps", minutes: 55, items: ["bench_press", "db_shoulder_press", "incline_db_press", "lateral_raise", "triceps_pushdown", "overhead_triceps"] },
  pull: { title: "Pull", short: "Pull", focus: "Back, rear shoulders and biceps", minutes: 55, items: ["lat_pulldown", "barbell_row", "cable_row", "face_pull", "biceps_curl", "hammer_curl"] },
  legs: { title: "Legs", short: "Legs", focus: "Quads, hamstrings, glutes, calves and core", minutes: 60, items: ["back_squat", "rdl", "leg_press", "leg_curl", "calf_raise", "plank"] },
  upper: { title: "Upper body", short: "Upper", focus: "Chest, back, shoulders, biceps and triceps", minutes: 60, items: ["db_bench_press", "db_row", "overhead_press", "pull_up", "biceps_curl", "overhead_triceps"] },
  lower: { title: "Lower body", short: "Lower", focus: "Hamstrings, glutes, quads, calves and core", minutes: 55, items: ["deadlift", "split_squat", "hip_thrust", "leg_extension", "calf_raise", "hanging_knee_raise"] },
  conditioning: { title: "Conditioning", short: "Cardio", focus: "Heart, grip and core", minutes: 35, items: ["rowing_machine", "kb_swing", "farmer_carry", "dead_bug", "plank"] },
  recovery: { title: "Active recovery", short: "Easy", focus: "A 30–45 min brisk walk, then stretch", minutes: 45, items: ["mobility"] },
} satisfies Record<string, Day>;

// Monday first; null is a rest day. Seven days still keeps two of them light.
const WEEKS: Record<(typeof WORKOUT_DAYS)[number], (keyof typeof DAYS | null)[]> = {
  3: ["full_a", null, "full_b", null, "full_c", null, null],
  4: ["upper_a", "lower_a", null, "upper_b", "lower_b", null, null],
  5: ["push", "pull", "legs", "upper", "lower", null, null],
  6: ["push", "pull", "legs", "push", "pull", "legs", null],
  7: ["push", "pull", "legs", "upper", "lower", "conditioning", "recovery"],
};

export type WorkoutItem = { key: ExKey; name: string; muscles: Muscle[]; video: string; dose: string };
export type Workout = { title: string; short: string; focus: string; minutes: number; items: WorkoutItem[] };

/** The 7 days of a week, Monday first; null is a rest day. */
export function weekPlan(days: number, goal: Goal): (Workout | null)[] {
  return (WEEKS[days as keyof typeof WEEKS] ?? WEEKS[5]).map((k) => {
    if (!k) return null;
    const { items, ...day } = DAYS[k] as Day;
    return { ...day, items: items.map((key) => ({ key, name: EX[key].name, muscles: EX[key].muscles, video: EX[key].video, dose: dose(EX[key], goal) })) };
  });
}

const dose = (e: Ex, goal: Goal) => e.dose ?? DOSE[goal][e.kind ?? "accessory"];

/** The main muscles a week trains, in a fixed order. */
export const musclesOf = (week: (Workout | null)[]) =>
  MAIN_MUSCLES.filter((m) => week.some((w) => w?.items.some((i) => i.muscles.includes(m))));

/** Monday = 0, for a "YYYY-MM-DD" date. */
export const weekday = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

export const EXERCISES = EX; // for the video check in tests
