import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { MEDIAPIPE_VERSION } from "./pose";

it("loads the WASM for the installed MediaPipe version", () => {
  const pkg = new URL("../../../node_modules/@mediapipe/tasks-vision/package.json", import.meta.url);
  expect(MEDIAPIPE_VERSION).toBe(JSON.parse(readFileSync(pkg, "utf8")).version);
});
