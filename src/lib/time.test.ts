import { describe, expect, it } from "vitest";
import { addDays, daysBetween, dueReminders, isDue, localDate, localMinutes, trial, validTimezone } from "./time";
import { DEFAULT_MEAL_TIMES as T } from "./time";

describe("time", () => {
  it("reads the local date and clock in any timezone", () => {
    const now = new Date("2026-12-13T20:00:00Z");
    expect(localDate("Asia/Kolkata", now)).toBe("2026-12-14"); // 01:30 next day
    expect(localMinutes("Asia/Kolkata", now)).toBe(90);
    expect(localDate("America/New_York", now)).toBe("2026-12-13");
  });

  it("sends the breakfast reminder at 7:00 local, before and after a DST change", () => {
    // New York moves to daylight time on 8 Mar 2026: 7:00 is 12:00Z before, 11:00Z after.
    expect(dueReminders(T, "America/New_York", new Date("2026-03-07T12:02:00Z"))).toEqual(["breakfast"]);
    expect(dueReminders(T, "America/New_York", new Date("2026-03-09T11:02:00Z"))).toEqual(["breakfast"]);
    expect(dueReminders(T, "America/New_York", new Date("2026-03-09T12:02:00Z"))).toEqual([]);
    // India: lunch at 13:00 -> reminder 12:00 IST = 06:30Z
    expect(dueReminders(T, "Asia/Kolkata", new Date("2026-12-13T06:35:00Z"))).toEqual(["lunch"]);
  });

  it("sends the workout reminder 30 minutes before", () => {
    // 18:00 IST workout -> 17:30 IST = 12:00Z
    expect(isDue("18:00", 30, "Asia/Kolkata", new Date("2026-12-13T12:03:00Z"))).toBe(true);
    expect(isDue("18:00", 30, "Asia/Kolkata", new Date("2026-12-13T11:58:00Z"))).toBe(false);
    expect(isDue("18:00", 30, "Asia/Kolkata", new Date("2026-12-13T12:11:00Z"))).toBe(false);
  });

  it("handles a reminder that wraps past midnight", () => {
    expect(dueReminders({ ...T, breakfast: "00:30" }, "UTC", new Date("2026-12-13T23:31:00Z"))).toEqual(["breakfast"]);
  });

  it("trial lasts exactly 3 days", () => {
    const start = "2026-12-13T10:00:00Z";
    expect(trial(start, new Date("2026-12-13T10:00:00Z"))).toMatchObject({ active: true, day: 1 });
    expect(trial(start, new Date("2026-12-15T11:00:00Z"))).toMatchObject({ active: true, day: 3 });
    expect(trial(start, new Date("2026-12-16T10:00:00Z")).active).toBe(false);
  });

  it("date maths and timezone check", () => {
    expect(daysBetween("2026-12-13", "2027-01-12")).toBe(30);
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(validTimezone("Asia/Kolkata")).toBe(true);
    expect(validTimezone("Mars/Olympus")).toBe(false);
  });
});
