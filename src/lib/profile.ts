import { z } from "zod";
import { ALLERGIES, DIETS, type Allergy, type Diet } from "./food-rules";
import type { Activity, Body, Goal, Sex } from "./numbers";
import { validTimezone, type MealTimes } from "./time";

export const CUISINES = {
  indian: "Indian home cooking",
  mediterranean: "Mediterranean",
  american: "American and Western",
  east_asian: "East Asian (Chinese, Japanese, Korean, Thai)",
  latin: "Mexican and Latin American",
  middle_eastern: "Middle Eastern",
  mixed: "a mix of world cuisines",
} as const;
export type Cuisine = keyof typeof CUISINES;

// What onboarding sends; checked again on the server.
export const ProfileInput = z.object({
  goal: z.enum(["lose", "lean", "gain"]),
  sex: z.enum(["male", "female"]),
  age: z.number().int().min(18).max(100),
  heightCm: z.number().min(120).max(230),
  weightKg: z.number().min(35).max(250),
  activity: z.enum(["low", "moderate", "high"]),
  diet: z.enum(DIETS),
  allergies: z.array(z.enum(ALLERGIES)).max(ALLERGIES.length),
  cuisine: z.enum(Object.keys(CUISINES) as [Cuisine, ...Cuisine[]]),
  timezone: z.string().refine(validTimezone),
});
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
  cuisine: Cuisine;
  allergies: Allergy[];
  meal_times: MealTimes;
  timezone: string;
  trial_started_at: string;
  role: "user" | "expert" | "admin";
};

export const bodyOf = (p: Profile): Body => ({
  sex: p.sex, age: p.age, heightCm: Number(p.height_cm), weightKg: Number(p.weight_kg), activity: p.activity,
});

export function cuisineFromTimezone(tz: string): Cuisine {
  if (/^Asia\/(Kolkata|Calcutta|Karachi|Dhaka|Kathmandu|Colombo)/.test(tz)) return "indian";
  if (/^Asia\/(Tokyo|Seoul|Shanghai|Hong_Kong|Taipei|Singapore|Bangkok|Ho_Chi_Minh|Manila|Jakarta|Kuala_Lumpur)/.test(tz)) return "east_asian";
  if (/^Asia\/(Dubai|Riyadh|Qatar|Kuwait|Bahrain|Muscat|Amman|Beirut|Baghdad|Tehran|Jerusalem)|^Africa\/Cairo/.test(tz)) return "middle_eastern";
  if (/^America\/(Mexico_City|Bogota|Lima|Santiago|Sao_Paulo|Argentina|Caracas)/.test(tz)) return "latin";
  if (/^Europe\/(Rome|Madrid|Athens|Lisbon|Istanbul|Zagreb)/.test(tz)) return "mediterranean";
  if (/^(America|Europe|Australia|Pacific\/Auckland)/.test(tz)) return "american";
  return "mixed";
}
