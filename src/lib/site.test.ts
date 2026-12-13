import { describe, expect, it } from "vitest";
import { safeNext } from "./site";

describe("safeNext", () => {
  const o = "https://fit.glimtalk.com";
  it("keeps paths on this site, query included", () => {
    expect(safeNext("/start?ref=abc", o)).toBe("/start?ref=abc");
    expect(safeNext(`${o}/app/experts`, o)).toBe("/app/experts");
  });
  it("sends anything else to Today", () => {
    for (const bad of [null, "", "//evil.com", "/\\evil.com", "/\t/evil.com", "https://evil.com/app", "javascript:alert(1)"]) {
      expect(safeNext(bad, o)).toBe("/app/today");
    }
  });
});
