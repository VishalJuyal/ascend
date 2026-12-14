import { describe, expect, it, vi } from "vitest";
import { access, isFreeEmail, isSalesEmail, price } from "./plans";

const start = "2026-12-13T10:00:00Z";
const day = (n: number) => new Date(Date.parse(start) + n * 86_400_000);
const me = { trial_started_at: start, trial_days: 3 };

describe("access", () => {
  it("free for 3 days, then locked", () => {
    expect(access(me, null, day(0))).toMatchObject({ locked: false, trialActive: true, trialDaysLeft: 3 });
    expect(access(me, null, day(2.5))).toMatchObject({ locked: false, trialDaysLeft: 1 });
    expect(access(me, null, day(3))).toMatchObject({ locked: true, trialDaysLeft: 0 });
  });

  it("a creator's link gives 7 days", () => {
    const fan = { ...me, trial_days: 7 };
    expect(access(fan, null, day(0)).trialDaysLeft).toBe(7);
    expect(access(fan, null, day(6.5))).toMatchObject({ locked: false, trialDaysLeft: 1 });
    expect(access(fan, null, day(7)).locked).toBe(true);
  });

  it("a live subscription unlocks and sets call limits", () => {
    const coach = { plan: "coach_monthly", status: "active", current_period_end: null };
    expect(access(me, coach, day(10))).toMatchObject({ locked: false, paid: true, plan: "coach_monthly", callsPerMonth: 2 });
    expect(access(me, { ...coach, status: "past_due" }, day(10)).callsPerMonth).toBe(2);
    expect(access(me, { ...coach, plan: "pro_monthly" }, day(10)).callsPerMonth).toBe(0);
  });

  it("cancelled or unknown plans don't unlock", () => {
    expect(access(me, { plan: "pro_monthly", status: "canceled", current_period_end: null }, day(10)).locked).toBe(true);
    expect(access(me, { plan: "free_forever", status: "active", current_period_end: null }, day(10)).locked).toBe(true);
  });

  it("gifts go only to listed emails", () => {
    vi.stubEnv("FREE_ACCESS_EMAILS", "a@x.com, Friend@Y.com");
    expect([isFreeEmail("a@x.com"), isFreeEmail("friend@y.com"), isFreeEmail("b@x.com"), isFreeEmail(undefined), isFreeEmail("")]).toEqual([true, true, false, false, false]);
    vi.stubEnv("FREE_ACCESS_EMAILS", "");
    expect(isFreeEmail("a@x.com")).toBe(false);
    vi.unstubAllEnvs();
  });

  it("only the listed sales team opens the leads page", () => {
    vi.stubEnv("SALES_EMAILS", "owner@x.com,Sales@Y.com");
    expect([isSalesEmail("owner@x.com"), isSalesEmail("sales@y.com"), isSalesEmail("a@x.com"), isSalesEmail(undefined)]).toEqual([true, true, false, false]);
    vi.unstubAllEnvs();
    expect(isSalesEmail("owner@x.com")).toBe(false);
  });

  it("formats prices per currency", () => {
    expect(price("coach_monthly", "usd")).toBe("$29.99");
    expect(price("coach_monthly", "inr")).toBe("₹999");
  });
});
