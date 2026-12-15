// Body numbers, all computed in code (never by the LLM).

export type Sex = "male" | "female";
export type Goal = "lose" | "lean" | "gain";
export type Activity = "low" | "moderate" | "high";

export type Body = { sex: Sex; age: number; heightCm: number; weightKg: number; activity: Activity };

const ACTIVITY_FACTOR: Record<Activity, number> = { low: 1.375, moderate: 1.55, high: 1.725 };
// Calories vs maintenance, and protein per kg, for each goal.
const GOAL_KCAL: Record<Goal, number> = { lose: -0.2, lean: -0.1, gain: 0.1 };
const GOAL_PROTEIN: Record<Goal, number> = { lose: 2.0, lean: 1.8, gain: 1.6 };
// Common safe floors for unsupervised diets.
const KCAL_FLOOR: Record<Sex, number> = { male: 1500, female: 1200 };

export const bmi = (heightCm: number, weightKg: number) => round1(weightKg / (heightCm / 100) ** 2);

export function bmiBand(value: number) {
  if (value < 18.5) return "Underweight";
  if (value < 25) return "Healthy";
  if (value < 30) return "Overweight";
  return "Obese";
}

// Mifflin-St Jeor resting energy.
export const bmr = ({ sex, age, heightCm, weightKg }: Body) =>
  10 * weightKg + 6.25 * heightCm - 5 * age + (sex === "male" ? 5 : -161);

export const tdee = (b: Body) => Math.round(bmr(b) * ACTIVITY_FACTOR[b.activity]);

export const underweight = (heightCm: number, weightKg: number) => bmi(heightCm, weightKg) < 18.5;

export function targets(b: Body, goal: Goal) {
  const maintain = tdee(b);
  // Never a calorie cut for someone underweight, whatever goal they picked (onboarding only offers Build muscle).
  const change = underweight(b.heightCm, b.weightKg) ? Math.max(0, GOAL_KCAL[goal]) : GOAL_KCAL[goal];
  const aim = roundTo(maintain * (1 + change), 10);
  // The floor, but a cut always stays a cut: a small or older body can burn about the floor, so it gets a gentle 10% under
  // what it burns instead (75, 155 cm, 50 kg: 1,360, not the floor's 1,500 against 1,511 burned).
  const kcal = change < 0 ? Math.min(Math.max(KCAL_FLOOR[b.sex], aim), roundTo(maintain * 0.9, 10)) : Math.max(KCAL_FLOOR[b.sex], aim);
  // Very heavy people get protein for a healthy-BMI weight, not their full weight.
  const proteinKg = Math.min(b.weightKg, 25 * (b.heightCm / 100) ** 2);
  const protein = Math.round(proteinKg * GOAL_PROTEIN[goal]);
  const fat = Math.round((kcal * 0.27) / 9);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { maintain, kcal, protein, fat, carbs, floored: kcal > aim };
}

// US Navy tape method, in cm. Hip is needed for women only.
export function navyBodyFat(sex: Sex, heightCm: number, waistCm: number, neckCm: number, hipCm = 0) {
  const pct =
    sex === "male"
      ? 495 / (1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(heightCm)) - 450
      : 495 / (1.29579 - 0.35004 * Math.log10(waistCm + hipCm - neckCm) + 0.221 * Math.log10(heightCm)) - 450;
  return round1(pct);
}

export type Slot = "breakfast" | "lunch" | "snack" | "dinner";
export const SLOTS: Slot[] = ["breakfast", "lunch", "snack", "dinner"];
const SLOT_SHARE: Record<Slot, number> = { breakfast: 0.25, lunch: 0.35, snack: 0.1, dinner: 0.3 };

export function slotTargets(t: { kcal: number; protein: number }, slot: Slot) {
  return { kcal: roundTo(t.kcal * SLOT_SHARE[slot], 10), protein: Math.round(t.protein * SLOT_SHARE[slot]) };
}

export const kgFromLb = (lb: number) => round1(lb * 0.45359237);
export const cmFromFtIn = (ft: number, inch: number) => round1((ft * 12 + inch) * 2.54);

function round1(n: number) {
  return Math.round(n * 10) / 10;
}
function roundTo(n: number, step: number) {
  return Math.round(n / step) * step;
}
