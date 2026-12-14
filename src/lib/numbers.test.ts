import { describe, expect, it } from "vitest";
import { bmi, bmiBand, cmFromFtIn, kgFromLb, navyBodyFat, slotTargets, targets, tdee } from "./numbers";

const man = { sex: "male", age: 28, heightCm: 175, weightKg: 80, activity: "moderate" } as const;

describe("numbers", () => {
  it("bmi and bands", () => {
    expect(bmi(175, 80)).toBe(26.1);
    expect(bmiBand(17)).toBe("Underweight");
    expect(bmiBand(22)).toBe("Healthy");
    expect(bmiBand(26.1)).toBe("Overweight");
    expect(bmiBand(31)).toBe("Obese");
  });

  it("tdee uses Mifflin-St Jeor", () => {
    // 10*80 + 6.25*175 - 5*28 + 5 = 1758.75; * 1.55
    expect(tdee(man)).toBe(2726);
  });

  it("goal changes calories and protein; macros add up", () => {
    const lose = targets(man, "lose");
    expect(lose.kcal).toBe(2180);
    expect(lose.protein).toBe(153); // capped at a BMI-25 weight: 76.6 kg * 2.0
    expect(targets(man, "gain").kcal).toBeGreaterThan(lose.maintain);
    expect(Math.abs(lose.protein * 4 + lose.carbs * 4 + lose.fat * 9 - lose.kcal)).toBeLessThan(10);
  });

  it("never goes under the calorie floor", () => {
    const t = targets({ sex: "female", age: 60, heightCm: 150, weightKg: 45, activity: "low" }, "lose");
    expect(t.kcal).toBe(1200);
    expect(t.floored).toBe(true);
  });

  it("never cuts calories for someone underweight", () => {
    const thin = { sex: "female", age: 19, heightCm: 165, weightKg: 38, activity: "moderate" } as const; // BMI 14
    expect(targets(thin, "lose").kcal).toBe(Math.round(targets(thin, "lose").maintain / 10) * 10);
    expect(targets(thin, "lean").kcal).toBe(targets(thin, "lose").kcal);
    expect(targets(thin, "gain").kcal).toBeGreaterThan(targets(thin, "lose").kcal);
  });

  it("navy body fat matches the published formula", () => {
    expect(navyBodyFat("male", 178, 90, 38)).toBe(20.1); // worked by hand from the formula
    expect(navyBodyFat("female", 165, 75, 33, 100)).toBe(29.4);
  });

  it("meal split and unit conversion", () => {
    expect(slotTargets({ kcal: 2000, protein: 150 }, "lunch")).toEqual({ kcal: 700, protein: 53 });
    expect(kgFromLb(176)).toBe(79.8);
    expect(cmFromFtIn(5, 9)).toBe(175.3);
  });
});
