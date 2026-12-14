import type { Bounds, Point } from "@/lib/squat";

const VOLT = "#c6f432"; // --color-volt
const ALERT = "#c2410c"; // --color-alert, only on the part that's at fault
const BONES = [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28], [27, 31], [28, 32]];
const JOINTS = [11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28];
/** A <video>, or the size of a decoded frame from an upload. */
type Sized = { videoWidth: number; videoHeight: number };

// object-fit: cover fills the screen, but a camera shaped unlike the screen (a portrait webcam
// on a laptop) would crop most of the body off, so that one is shown with contain.
export function fit(video: Sized, w: number, h: number, whole = false) {
  const [sx, sy] = [w / video.videoWidth, h / video.videoHeight];
  const contain = whole || Math.min(sx, sy) / Math.max(sx, sy) < 0.6;
  const s = contain ? Math.min(sx, sy) : Math.max(sx, sy);
  return { s, x: (w - video.videoWidth * s) / 2, y: (h - video.videoHeight * s) / 2, contain };
}

/** The part of the video frame that is on screen, normalised like the landmarks. */
export function visibleBounds(video: Sized, el: HTMLElement): Bounds | undefined {
  if (!video.videoWidth || !el.clientWidth) return undefined;
  const { s, x, y } = fit(video, el.clientWidth, el.clientHeight);
  const [dx, dy] = [Math.max(0, -x / (video.videoWidth * s)), Math.max(0, -y / (video.videoHeight * s))];
  return { x0: dx, y0: dy, x1: 1 - dx, y1: 1 - dy };
}

/** Thin skeleton over the video: volt, with the joints at fault (bad) and the bones between them in the warm accent.
 * picture: a frame to draw under it. whole: letterboxed (object-fit: contain). good: volt dots, for a rep done right. */
export function drawPose(canvas: HTMLCanvasElement, video: Sized, lm: Point[] | null, bad: ReadonlySet<number> | null, picture?: CanvasImageSource, { whole = false, good = false } = {}) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const [w, h] = [Math.round(canvas.clientWidth * dpr), Math.round(canvas.clientHeight * dpr)];
  if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, w, h);
  if (!video.videoWidth) return;
  const { s, x, y } = fit(video, w, h, whole);
  ctx.shadowBlur = 0; // the bones' shadow from the last frame would blur the picture too
  if (picture) ctx.drawImage(picture, x, y, video.videoWidth * s, video.videoHeight * s);
  if (!lm) return;
  const at = (p: Point): [number, number] => [x + p.x * video.videoWidth * s, y + p.y * video.videoHeight * s];
  const ok = (i: number) => !!lm[i] && (lm[i].visibility ?? 1) >= 0.5;

  ctx.lineCap = "round";
  ctx.lineWidth = 3 * dpr;
  ctx.shadowColor = "rgba(20, 22, 26, 0.5)"; // keeps thin lines readable on bright walls
  ctx.shadowBlur = 6 * dpr;
  for (const [a, b] of BONES) {
    if (!ok(a) || !ok(b)) continue;
    ctx.strokeStyle = bad?.has(a) && bad.has(b) ? ALERT : VOLT;
    ctx.beginPath();
    ctx.moveTo(...at(lm[a]));
    ctx.lineTo(...at(lm[b]));
    ctx.stroke();
  }
  for (const i of new Set([...JOINTS, ...(bad ?? [])])) {
    if (!ok(i)) continue;
    const red = !!bad?.has(i);
    ctx.fillStyle = red ? ALERT : good ? VOLT : "#ffffff";
    ctx.beginPath();
    ctx.arc(...at(lm[i]), (red || good ? 5 : 3.5) * dpr, 0, Math.PI * 2);
    ctx.fill();
  }
}
