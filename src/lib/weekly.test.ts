import { describe, expect, it } from "vitest";
import type { Progress } from "./progress";
import { reportDue, weeklyEmail } from "./weekly";

const p: Progress = {
  mood: "building", streak: 3, calendar: [],
  meals: { ticked: 18, due: 28 }, workouts: { done: 2, planned: 4 },
  form: { name: "Hip thrust", score: 72, change: 6 },
  weight: { latest: 78.4, change: -1.2, weeks: 3, points: [{ day: "2026-11-23", kg: 79.6 }, { day: "2026-12-14", kg: 78.4 }] },
  tips: [{ text: "Weigh yourself once a week and log it below.", href: "#weight" }, { text: "Dinner is the meal you miss most.", href: "/app/today" }, { text: "A third tip." }],
};

describe("weeklyEmail", () => {
  const e = weeklyEmail({ name: "Vishal <b>J</b>", p, items: 42, site: "https://fit.example", stop: "https://fit.example/email/stop?u=1&t=x" });
  it("says the week in numbers, with two tips and the grocery list", () => {
    expect(e.subject).toBe("Your week: 18 of 28 meals, 2 of 4 workouts");
    expect(e.text).toContain("Weight: 78.4 kg (−1.2 kg in 3 weeks)");
    expect(e.text).toContain("Form score: 72 · Hip thrust");
    expect(e.text).toContain("- Weigh yourself once a week and log it on Me.");
    expect(e.text).not.toContain("A third tip");
    expect(e.text).toContain("42 things to buy. https://fit.example/app/today/groceries");
    expect(e.html).toContain('href="https://fit.example/app/me#weight"');
  });
  it("escapes what members typed", () => {
    expect(e.html).toContain("Hi Vishal,");
    expect(e.html).not.toContain("<b>J</b>");
  });
  it("leaves the grocery list out after the plan's month", () => {
    const later = weeklyEmail({ name: null, p: { ...p, meals: { ticked: 0, due: 0 } }, items: null, site: "https://fit.example", stop: "s" });
    expect(later.subject).toBe("Your first week on Ascend starts now");
    expect(later.html).not.toContain("grocery list");
  });
});

describe("reportDue", () => {
  it("is Sunday from 6 pm in the member's time zone", () => {
    expect(reportDue("Asia/Kolkata", new Date("2026-12-13T12:30:00Z"))).toBe(true); // Sun 18:00 IST
    expect(reportDue("Asia/Kolkata", new Date("2026-12-13T12:29:00Z"))).toBe(false);
    expect(reportDue("Asia/Kolkata", new Date("2026-12-13T18:31:00Z"))).toBe(false); // Monday 00:01 IST
    expect(reportDue("America/New_York", new Date("2026-12-13T23:00:00Z"))).toBe(true); // Sun 18:00 EST
  });
});
