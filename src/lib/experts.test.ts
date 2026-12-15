import { describe, expect, it } from "vitest";
import { hasHours, openSlots, periodStart, rangeToSlots, rating, slotsToRange, tier, zonedTime } from "./experts";

const e = (calls: number, sum: number, count: number, kind = "coach" as const) => ({ kind, calls_done: calls, rating_sum: sum, rating_count: count });

describe("experts", () => {
  it("tiers come from calls and a Bayesian rating", () => {
    expect(tier(e(5, 25, 5))).toBe("new"); // five 5-star reviews, but only 5 calls
    expect(tier(e(25, 23 * 4.8, 23))).toBe("rising");
    expect(tier(e(150, 140 * 4.9, 140))).toBe("top");
    expect(tier(e(150, 140 * 4.2, 140))).toBe("new"); // busy but poorly rated stays on the base rate
    expect(tier({ ...e(0, 0, 0), kind: "doctor" })).toBe("doctor");
    expect(rating(e(0, 0, 0))).toBe(4);
    expect(rating(e(3, 15, 3))).toBeCloseTo(4.23, 2);
  });

  it("converts an expert's local time to a real instant across DST", () => {
    expect(zonedTime("2026-12-14", "18:30", "Asia/Kolkata").toISOString()).toBe("2026-12-14T13:00:00.000Z");
    expect(zonedTime("2026-03-07", "09:00", "America/New_York").toISOString()).toBe("2026-03-07T14:00:00.000Z");
    expect(zonedTime("2026-03-09", "09:00", "America/New_York").toISOString()).toBe("2026-03-09T13:00:00.000Z");
  });

  it("lists open slots, skipping booked and too-soon ones", () => {
    const now = new Date("2026-12-14T10:00:00Z"); // Monday 15:30 in India
    const avail = { mon: ["16:00", "18:00", "19:00"], tue: ["18:00"] };
    const slots = openSlots(avail, "Asia/Kolkata", ["2026-12-15T12:30:00Z"], now, 8);
    // Mon 16:00 is 30 min away (too soon), Tue 18:00 is booked; this Monday and next Monday evenings are open
    expect(slots.map((s) => s.toISOString())).toEqual([
      "2026-12-14T12:30:00.000Z",
      "2026-12-14T13:30:00.000Z",
      "2026-12-21T10:30:00.000Z",
      "2026-12-21T12:30:00.000Z",
      "2026-12-21T13:30:00.000Z",
    ]);
  });

  it("billing month starts one month before the period end", () => {
    expect(periodStart("2027-01-13T10:00:00Z").toISOString()).toBe("2026-12-13T10:00:00.000Z");
    expect(periodStart("2027-03-31T10:00:00Z").toISOString()).toBe("2027-02-28T10:00:00.000Z"); // not 3 Mar
    expect(periodStart("2028-03-31T10:00:00Z").toISOString()).toBe("2028-02-29T10:00:00.000Z");
    expect(periodStart("2027-05-31T10:00:00Z").toISOString()).toBe("2027-04-30T10:00:00.000Z");
  });
});

describe("weekly hours", () => {
  it("turns a range into 30-minute call starts and back", () => {
    expect(rangeToSlots("18:00", "20:00")).toEqual(["18:00", "18:30", "19:00", "19:30"]);
    expect(rangeToSlots("23:00", "24:00")).toEqual(["23:00", "23:30"]);
    expect(rangeToSlots("20:00", "18:00")).toEqual([]);
    expect(slotsToRange(["19:00", "18:00", "18:30"])).toEqual({ from: "18:00", to: "19:30" });
    expect(slotsToRange(["23:30"])).toEqual({ from: "23:30", to: "24:00" });
    expect(slotsToRange([])).toBeNull();
    expect(slotsToRange(undefined)).toBeNull();
  });

  it("knows when an expert has no hours yet", () => {
    expect(hasHours({})).toBe(false);
    expect(hasHours({ mon: [] })).toBe(false);
    expect(hasHours({ mon: ["18:00"] })).toBe(true);
  });
});
