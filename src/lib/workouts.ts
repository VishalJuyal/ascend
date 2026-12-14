// Gym workouts: a fixed weekly split for each number of training days, with sets and reps set by goal.
// Kept in code, not written by the AI, so every exercise has a checked technique video and every week trains
// every main muscle (workouts.test.ts checks that). Women get their own weeks, with more glute and leg work (what
// most women's programs train), and videos where a woman shows each exercise.
import type { Goal, Sex } from "./numbers";

export const WORKOUT_DAYS = [3, 4, 5, 6, 7] as const;

export const MAIN_MUSCLES = ["Chest", "Back", "Shoulders", "Biceps", "Triceps", "Quads", "Hamstrings", "Glutes", "Calves", "Core"] as const;
type Muscle = (typeof MAIN_MUSCLES)[number] | "Forearms" | "Heart" | "Whole body";

type Kind = "main" | "accessory";
// video: YouTube id; female: the same exercise shown by a woman, for women's plans. timed: held or done for time or
// distance, so the form check gives seconds, not reps.
type Ex = { name: string; muscles: Muscle[]; video: string; female?: string; kind?: Kind; dose?: string; timed?: true };

// Main lifts get heavier, lower-rep sets. A fixed dose (holds, carries, cardio) is the same for every goal.
const EX = {
  bench_press: { name: "Barbell bench press", muscles: ["Chest", "Triceps", "Shoulders"], kind: "main", video: "rT7DgCr-3pg" },
  incline_db_press: { name: "Incline dumbbell press", muscles: ["Chest", "Shoulders", "Triceps"], video: "8iPEnn-ltC8", female: "6tW4LUaOxlE" },
  db_bench_press: { name: "Dumbbell bench press", muscles: ["Chest", "Triceps"], video: "VmB1G1K7v94", female: "YwrzZaNqJWU" },
  push_up: { name: "Push-up (on your knees is fine)", muscles: ["Chest", "Triceps", "Shoulders"], dose: "3 sets, stop 1–2 reps before you fail", video: "P3D2PPMYWjk", female: "P3D2PPMYWjk" },
  db_shoulder_press: { name: "Seated dumbbell shoulder press", muscles: ["Shoulders", "Triceps"], video: "qEwKCR5JCog", female: "xg-7dS8ZGKE" },
  overhead_press: { name: "Barbell overhead press", muscles: ["Shoulders", "Triceps", "Core"], kind: "main", video: "2yjwXTZQDDI" },
  lateral_raise: { name: "Lateral raise", muscles: ["Shoulders"], video: "3VcKaXpzqRo", female: "J7TEHXMG-8E" },
  triceps_pushdown: { name: "Cable triceps pushdown", muscles: ["Triceps"], video: "2-LAMcpzODU", female: "8S8DiKc2Zi8" },
  overhead_triceps: { name: "Overhead triceps extension", muscles: ["Triceps"], video: "YbX7Wd8jQ-Q", female: "YM8iX9BJWjA" },
  lat_pulldown: { name: "Lat pulldown", muscles: ["Back", "Biceps"], video: "CAwf7n6Luuc", female: "8XSbFIO3-vQ" },
  pull_up: { name: "Pull-up (assisted is fine)", muscles: ["Back", "Biceps"], dose: "3 sets, stop 1–2 reps before you fail", video: "eGo4IYlbE5g" },
  barbell_row: { name: "Barbell row", muscles: ["Back", "Biceps"], kind: "main", video: "G8l_8chR5BE" },
  db_row: { name: "One-arm dumbbell row", muscles: ["Back", "Biceps"], video: "pYcpY20QaE8", female: "nehAvSrfUOg" },
  cable_row: { name: "Seated cable row", muscles: ["Back", "Biceps"], video: "GZbfZ033f74", female: "uZ0r6iYcLwo" },
  face_pull: { name: "Face pull", muscles: ["Shoulders", "Back"], video: "rep-qVOkqgk", female: "tkLTR4b6cAk" },
  biceps_curl: { name: "Dumbbell curl", muscles: ["Biceps"], video: "ykJmrZ5v0Oo", female: "sipHIk-GFQs" },
  hammer_curl: { name: "Hammer curl", muscles: ["Biceps", "Forearms"], video: "zC3nLlEvin4" },
  back_squat: { name: "Barbell back squat", muscles: ["Quads", "Glutes"], kind: "main", video: "7v_V6xiA_AA", female: "kscmyDIU-Tc" },
  goblet_squat: { name: "Goblet squat", muscles: ["Quads", "Glutes", "Core"], video: "MeIiIdhvXT4", female: "Pz-mEGJKwWQ" },
  rdl: { name: "Romanian deadlift", muscles: ["Hamstrings", "Glutes"], kind: "main", video: "JCXUYuzwNrM", female: "ndfZi5fDaVM" },
  deadlift: { name: "Deadlift", muscles: ["Hamstrings", "Glutes", "Back"], kind: "main", video: "VGZrATR1O4E" },
  leg_press: { name: "Leg press", muscles: ["Quads", "Glutes"], video: "oujca3_Shgw", female: "n1MQcwTN7YQ" },
  walking_lunge: { name: "Walking lunge", muscles: ["Quads", "Glutes"], dose: "3 × 10 steps each leg", video: "Pbmj6xPo-Hw", female: "kRzcRkKy1ns" },
  split_squat: { name: "Bulgarian split squat", muscles: ["Quads", "Glutes"], dose: "3 × 8–10 each leg", video: "2C-uNgKwPLE", female: "9FOMyxA3Lw4" },
  leg_curl: { name: "Leg curl", muscles: ["Hamstrings"], video: "ELOCsoDSmrg", female: "Z8NGE4GT0YQ" },
  leg_extension: { name: "Leg extension", muscles: ["Quads"], video: "YyvSfVjQeL0" },
  hip_thrust: { name: "Hip thrust", muscles: ["Glutes", "Hamstrings"], video: "pBH7pKHn-dI", female: "4hYRM_60BD4" },
  cable_kickback: { name: "Cable glute kickback", muscles: ["Glutes"], dose: "3 × 12–15 each leg", video: "l4zReIOfPCQ", female: "l4zReIOfPCQ" },
  hip_abduction: { name: "Hip abduction machine", muscles: ["Glutes"], dose: "3 × 15–20", video: "Nw09BzZPyVs", female: "Nw09BzZPyVs" },
  calf_raise: { name: "Standing calf raise", muscles: ["Calves"], dose: "3 × 12–15", video: "3UWi44yN-wM", female: "Mjkh9vBfm_E" },
  plank: { name: "Plank", muscles: ["Core"], dose: "3 × 30–45 s", timed: true, video: "pSHjTRCQxIw", female: "Lnz0rvwvNVA" },
  hanging_knee_raise: { name: "Hanging knee raise", muscles: ["Core"], dose: "3 × 10–15", video: "X-ACS9vpRyU" },
  dead_bug: { name: "Dead bug", muscles: ["Core"], dose: "3 × 8 each side", video: "GbSC02oU3To", female: "iGxWcq8Wils" },
  kb_swing: { name: "Kettlebell swing", muscles: ["Glutes", "Hamstrings", "Heart"], dose: "4 × 15", video: "LBhaLLc153A", female: "sSESeQAir2M" },
  farmer_carry: { name: "Farmer's carry", muscles: ["Forearms", "Core"], dose: "4 × 30 m", timed: true, video: "Fkzk_RqlYig", female: "7mzKcADa46c" },
  rowing_machine: { name: "Rowing machine", muscles: ["Heart", "Back", "Quads"], dose: "10 min: 1 min hard, 1 min easy", timed: true, video: "4zWu1yuJ0_g", female: "4zWu1yuJ0_g" },
  mobility: { name: "Full-body stretch", muscles: ["Whole body"], dose: "10 min, follow along", timed: true, video: "yLDAHd_C7G0", female: "JSo0GOmzTPg" },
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
  // Women's weeks. 3 days: every session is still the whole body, glutes and legs first.
  w_full_a: { title: "Full body A", short: "Full A", focus: "Glutes, legs, back, chest, shoulders and core", minutes: 55, items: ["hip_thrust", "goblet_squat", "lat_pulldown", "db_bench_press", "lateral_raise", "plank"] },
  w_full_b: { title: "Full body B", short: "Full B", focus: "Hamstrings, glutes, legs, back, chest, calves and core", minutes: 55, items: ["rdl", "walking_lunge", "cable_row", "incline_db_press", "calf_raise", "dead_bug"] },
  w_full_c: { title: "Full body C", short: "Full C", focus: "Legs, glutes, back, chest and shoulders", minutes: 55, items: ["split_squat", "leg_curl", "cable_kickback", "db_row", "push_up", "db_shoulder_press"] },
  // 4 days and more: lower and upper, twice each, then a glute day.
  w_lower_a: { title: "Lower A", short: "Lower", focus: "Glutes, hamstrings, quads and calves", minutes: 55, items: ["hip_thrust", "rdl", "walking_lunge", "leg_curl", "hip_abduction", "calf_raise"] },
  w_upper_a: { title: "Upper A", short: "Upper", focus: "Back, shoulders, chest and triceps", minutes: 50, items: ["lat_pulldown", "db_shoulder_press", "db_bench_press", "cable_row", "lateral_raise", "triceps_pushdown"] },
  w_lower_b: { title: "Lower B", short: "Lower", focus: "Quads, glutes, calves and core", minutes: 55, items: ["back_squat", "split_squat", "leg_press", "cable_kickback", "calf_raise", "plank"] },
  w_upper_b: { title: "Upper B", short: "Upper", focus: "Back, chest, shoulders, biceps, triceps and core", minutes: 50, items: ["db_row", "incline_db_press", "face_pull", "biceps_curl", "overhead_triceps", "dead_bug"] },
  w_glutes: { title: "Glutes", short: "Glutes", focus: "Glutes, legs, heart and core", minutes: 45, items: ["hip_thrust", "goblet_squat", "kb_swing", "cable_kickback", "hip_abduction", "dead_bug"] },
} satisfies Record<string, Day>;

// Monday first; null is a rest day. Seven days still keeps two of them light.
const WEEKS: Record<(typeof WORKOUT_DAYS)[number], (keyof typeof DAYS | null)[]> = {
  3: ["full_a", null, "full_b", null, "full_c", null, null],
  4: ["upper_a", "lower_a", null, "upper_b", "lower_b", null, null],
  5: ["push", "pull", "legs", "upper", "lower", null, null],
  6: ["push", "pull", "legs", "push", "pull", "legs", null],
  7: ["push", "pull", "legs", "upper", "lower", "conditioning", "recovery"],
};
const WOMEN: typeof WEEKS = {
  3: ["w_full_a", null, "w_full_b", null, "w_full_c", null, null],
  4: ["w_lower_a", "w_upper_a", null, "w_lower_b", "w_upper_b", null, null],
  5: ["w_lower_a", "w_upper_a", "w_lower_b", "w_upper_b", "w_glutes", null, null],
  6: ["w_lower_a", "w_upper_a", "w_lower_b", "w_upper_b", "w_glutes", "conditioning", null],
  7: ["w_lower_a", "w_upper_a", "w_lower_b", "w_upper_b", "w_glutes", "conditioning", "recovery"],
};

export type WorkoutItem = { key: ExKey; name: string; muscles: Muscle[]; video: string; dose: string };
export type Workout = { title: string; short: string; focus: string; minutes: number; items: WorkoutItem[] };

/** The 7 days of a week, Monday first; null is a rest day. */
export function weekPlan(days: number, goal: Goal, sex: Sex): (Workout | null)[] {
  const weeks = sex === "female" ? WOMEN : WEEKS;
  return (weeks[days as keyof typeof weeks] ?? weeks[5]).map((k) => {
    if (!k) return null;
    const { items, ...day } = DAYS[k] as Day;
    return {
      ...day,
      items: items.map((key) => {
        const e: Ex = EX[key];
        return { key, name: e.name, muscles: e.muscles, video: (sex === "female" && e.female) || e.video, dose: dose(e, goal) };
      }),
    };
  });
}

const dose = (e: Ex, goal: Goal) => e.dose ?? DOSE[goal][e.kind ?? "accessory"];

/** The main muscles a week trains, in a fixed order. */
export const musclesOf = (week: (Workout | null)[]) =>
  MAIN_MUSCLES.filter((m) => week.some((w) => w?.items.some((i) => i.muscles.includes(m))));

/** Monday = 0, for a "YYYY-MM-DD" date. */
export const weekday = (date: string) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

export const EXERCISES = EX; // for the video check in tests, and the form check
/** Exercises the AI form check takes: all but the follow-along stretch, which has no set to film. */
export const canCheck = (key: string): key is ExKey => Object.hasOwn(EX, key) && key !== "mobility";
