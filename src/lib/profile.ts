import { z } from "zod";
import { DIETS, RESTRICTIONS, type Allergy, type Diet } from "./food-rules";
import { underweight, type Activity, type Body, type Goal, type Sex } from "./numbers";
import { validTimezone, type MealTimes } from "./time";
import { PLACES, type Place } from "./workouts";

// What onboarding sends; checked again on the server.
export const ProfileInput = z.object({
  name: z.string().trim().max(60).nullish().transform((s) => s || null),
  goal: z.enum(["lose", "lean", "gain"]),
  sex: z.enum(["male", "female"]),
  age: z.number().int().min(18).max(100),
  heightCm: z.number().min(120).max(230),
  weightKg: z.number().min(35).max(250),
  activity: z.enum(["low", "moderate", "high"]),
  diet: z.enum(DIETS),
  allergies: z.array(z.enum(RESTRICTIONS)).max(RESTRICTIONS.length),
  workoutDays: z.number().int().min(3).max(7),
  workoutPlace: z.enum(PLACES),
  timezone: z.string().refine(validTimezone),
}).refine((p) => p.goal === "gain" || !underweight(p.heightCm, p.weightKg), { message: "Underweight: Build muscle only", path: ["goal"] });
export type ProfileInput = z.infer<typeof ProfileInput>;

// A row of public.profiles.
export type Profile = {
  id: string;
  name: string | null;
  sex: Sex;
  age: number;
  height_cm: number;
  weight_kg: number;
  activity: Activity;
  goal: Goal;
  diet: Diet;
  allergies: Allergy[];
  meal_times: MealTimes;
  workout_days: number;
  workout_place: Place;
  workout_time: string; // "HH:MM"
  timezone: string;
  trial_started_at: string;
  trial_days: number; // 7 when they joined through a creator's or expert's link
  weekly_email: boolean;
  role: "user" | "expert" | "admin";
  referred_by: string | null; // the expert whose link they signed up through
};

export const GOAL_LABEL = { lose: "Lose fat", lean: "Get lean", gain: "Build muscle" } as const;
export const DIET_LABEL = { nonveg: "Eats everything", egg: "Vegetarian + eggs", veg: "Vegetarian", vegan: "Vegan" } as const;

type GoogleUser = { identities?: { provider: string; identity_data?: Record<string, string> }[]; user_metadata?: Record<string, string> };

// The email Google vouches for. Gifts and staff access use this, not user.email, so nobody can claim someone else's.
export const googleEmail = (user: GoogleUser | null | undefined): string | undefined =>
  user?.identities?.find((i) => i.provider === "google")?.identity_data?.email;

// Linking Google to a guest leaves Google's name and photo on the identity only, so they get copied to user_metadata once.
export function googleMetaToCopy({ identities, user_metadata: meta = {} }: GoogleUser) {
  const g = identities?.find((i) => i.provider === "google")?.identity_data;
  const full_name = g?.full_name ?? g?.name;
  if (!full_name || meta.full_name || meta.name) return null;
  return { full_name, avatar_url: g?.avatar_url ?? g?.picture };
}

export const bodyOf = (p: Profile): Body => ({
  sex: p.sex, age: p.age, heightCm: Number(p.height_cm), weightKg: Number(p.weight_kg), activity: p.activity,
});
