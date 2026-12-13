import type { PoseLandmarker } from "@mediapipe/tasks-vision";

// The WASM must match the installed JS bundle (package.json pins it; pose.test.ts checks).
// 0.10.x on purpose: 1.x posts usage stats to Google every minute.
export const MEDIAPIPE_VERSION = "0.10.35";
const WASM = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`;
const MODEL =
  "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/latest/pose_landmarker_lite.task";

/** Downloads MediaPipe only when called, so the page stays light. GPU first, CPU when that fails. */
export async function loadPoseLandmarker(delegate?: "CPU"): Promise<PoseLandmarker> {
  const { FilesetResolver, PoseLandmarker } = await import("@mediapipe/tasks-vision");
  const files = await FilesetResolver.forVisionTasks(WASM);
  const create = (d: "GPU" | "CPU") =>
    PoseLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: MODEL, delegate: d }, runningMode: "VIDEO", numPoses: 1 });
  if (delegate) return create(delegate);
  try {
    return await create("GPU");
  } catch {
    return create("CPU");
  }
}
