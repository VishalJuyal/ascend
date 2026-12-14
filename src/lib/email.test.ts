import { describe, expect, it } from "vitest";
import { callInvite } from "./email";

describe("callInvite", () => {
  it("is a 30-minute UTC event with the link, and escapes names", () => {
    const ics = callInvite({ id: "b1", startsAt: "2026-12-16T13:00:00.000Z", title: "Ascend call with Rao, Asha; coach", url: "https://meet.jit.si/ascend-x" }, new Date("2026-12-14T10:00:00Z"));
    expect(ics).toContain("DTSTART:20261216T130000Z\r\nDTEND:20261216T133000Z\r\n");
    expect(ics).toContain("SUMMARY:Ascend call with Rao\\, Asha\\; coach\r\n");
    expect(ics).toContain("URL:https://meet.jit.si/ascend-x\r\n");
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n") && ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
});
