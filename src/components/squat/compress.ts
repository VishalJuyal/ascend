// Big uploads are re-encoded on the phone to about 10 MB before the pose model reads them: at most 720p and
// 30 fps, no sound, and only the first minute (all the check reads). The model sees 256 px, so nothing it
// needs is lost, and the video still never leaves the phone.
const MB = 1_000_000; // phones and Finder count file sizes in decimal MB
export const MAX_VIDEO_BYTES = 100 * MB;
export const VIDEO_MAX_S = 60;
const TARGET_BYTES = 10 * MB;
/** "51.8 MB", the way phones show a file's size. */
export const formatMB = (bytes: number) => `${(bytes / MB).toFixed(1)} MB`;

/** A smaller copy of the video, or the original when it's small already or this browser can't re-encode it. */
export async function compressVideo(file: File, onProgress: (share: number) => void, signal: AbortSignal): Promise<Blob> {
  if (file.size <= TARGET_BYTES || typeof VideoEncoder === "undefined") return file;
  const { BlobSource, BufferTarget, Conversion, Input, MATROSKA, MP4, Mp4OutputFormat, Output, QTFF, Quality, WEBM } = await import("mediabunny");
  const input = new Input({ formats: [MP4, QTFF, WEBM, MATROSKA], source: new BlobSource(file) });
  try {
    const track = await input.getPrimaryVideoTrack();
    if (!track) return file;
    const [w, h, duration] = await Promise.all([track.getDisplayWidth(), track.getDisplayHeight(), input.computeDuration()]);
    const end = Math.min(duration, VIDEO_MAX_S);
    const output = new Output({ format: new Mp4OutputFormat(), target: new BufferTarget() });
    const conversion = await Conversion.init({
      input,
      output,
      video: {
        ...(w >= h ? { width: Math.min(w, 1280) } : { height: Math.min(h, 1280) }),
        frameRate: 30,
        // 10% under the target leaves room for the container and bitrate overshoot; short clips stop at 4 Mbps.
        quality: new Quality({ bitrate: Math.round(Math.min(4_000_000, (TARGET_BYTES * 8 * 0.9) / end)) }),
        allowTransformationMetadata: false, // bake a phone's rotation into the frames
      },
      audio: { discard: true },
      trim: { start: 0, end },
    });
    if (!conversion.isValid || signal.aborted) return file;
    signal.addEventListener("abort", () => void conversion.cancel());
    conversion.onProgress = onProgress;
    await conversion.execute();
    const out = output.target.buffer;
    return out && out.byteLength < file.size ? new Blob([out], { type: "video/mp4" }) : file;
  } catch {
    return file; // can't decode or encode it here: the model reads the original
  } finally {
    input.dispose();
  }
}
