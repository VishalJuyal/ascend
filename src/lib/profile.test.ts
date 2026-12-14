import { describe, expect, it } from "vitest";
import { googleEmail, googleMetaToCopy, ProfileInput } from "./profile";

describe("ProfileInput name", () => {
  const base = { goal: "gain", sex: "male", age: 30, heightCm: 178, weightKg: 76, activity: "moderate", diet: "nonveg", allergies: [], workoutDays: 5, workoutPlace: "gym", timezone: "Asia/Kolkata" };

  it("keeps the name they typed, trimmed, and saves a blank one as no name", () => {
    expect(ProfileInput.parse({ ...base, name: "  Asha Rao " }).name).toBe("Asha Rao");
    expect(ProfileInput.parse({ ...base, name: "   " }).name).toBeNull();
    expect(ProfileInput.parse(base).name).toBeNull();
  });
});

const google = { provider: "google", identity_data: { full_name: "Asha Rao", avatar_url: "https://lh3.googleusercontent.com/a/x" } };

describe("googleMetaToCopy", () => {
  it("copies Google's name and photo onto a guest who just linked Google", () => {
    expect(googleMetaToCopy({ identities: [google], user_metadata: {} })).toEqual({
      full_name: "Asha Rao",
      avatar_url: "https://lh3.googleusercontent.com/a/x",
    });
  });

  it("leaves a Google sign-up alone, it already has them", () => {
    expect(googleMetaToCopy({ identities: [google], user_metadata: { full_name: "Asha Rao" } })).toBeNull();
  });

  it("does nothing for a guest without Google", () => {
    expect(googleMetaToCopy({ identities: [], user_metadata: {} })).toBeNull();
  });
});

describe("googleEmail", () => {
  it("trusts only the email on the Google identity", () => {
    const google = { provider: "google", identity_data: { email: "a@gmail.com" } };
    expect(googleEmail({ identities: [google] })).toBe("a@gmail.com");
    expect(googleEmail({ identities: [{ provider: "email", identity_data: { email: "a@gmail.com" } }] })).toBeUndefined();
    expect(googleEmail({})).toBeUndefined();
    expect(googleEmail(null)).toBeUndefined();
  });
});

it("ProfileInput only lets someone underweight build muscle", () => {
  const thin = { sex: "female", age: 19, heightCm: 165, weightKg: 38, activity: "moderate", diet: "veg", allergies: [], workoutDays: 3, workoutPlace: "home", timezone: "Asia/Kolkata" };
  expect(ProfileInput.safeParse({ ...thin, goal: "lose" }).success).toBe(false);
  expect(ProfileInput.safeParse({ ...thin, goal: "lean" }).success).toBe(false);
  expect(ProfileInput.safeParse({ ...thin, goal: "gain" }).success).toBe(true);
});
