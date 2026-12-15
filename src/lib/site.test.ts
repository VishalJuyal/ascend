import { describe, expect, it } from "vitest";
import { isInAppBrowser, safeNext } from "./site";

describe("safeNext", () => {
  const o = "https://ascend-cyan-xi.vercel.app";
  it("keeps paths on this site, query included", () => {
    expect(safeNext("/start?ref=abc", o)).toBe("/start?ref=abc");
    expect(safeNext(`${o}/app/experts`, o)).toBe("/app/experts");
  });
  it("sends anything else to Today", () => {
    for (const bad of [null, "", "//evil.com", "/\\evil.com", "/\t/evil.com", "https://evil.com/app", "javascript:alert(1)", "/.//evil.com", "/%2e//evil.com", "/x/..//evil.com", "/.\\/evil.com"]) {
      expect(safeNext(bad, o)).toBe("/app/today");
    }
  });
});

it("isInAppBrowser spots the apps whose own browser Google refuses", () => {
  const ig = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 357.0.0.25.101 (iPhone15,2; iOS 18_1; en_US)";
  const fb = "Mozilla/5.0 (Linux; Android 14; Pixel 8; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/490.0.0.27.68;]";
  const tiktok = "Mozilla/5.0 (Linux; Android 13; SM-A536E; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0 Mobile Safari/537.36 trill_340002 BytedanceWebview/d8a21c6";
  for (const ua of [ig, fb, tiktok]) expect(isInAppBrowser(ua)).toBe(true);
  const safari = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
  const chrome = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";
  for (const ua of [safari, chrome, null]) expect(isInAppBrowser(ua)).toBe(false);
});
