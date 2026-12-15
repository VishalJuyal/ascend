"use client";

import type { PoseLandmarker } from "@mediapipe/tasks-vision";
import type { WrappedCanvas } from "mediabunny";
import { ArrowLeft, ArrowRight, CircleNotch, Play, Stop, VideoCameraSlash, X } from "@phosphor-icons/react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type RefObject } from "react";
import { checkForm, saveCheck } from "@/app/app/train/actions";
import { analyzeSet, clock, nearestAt, type SetReport, type TrackFrame } from "@/lib/form";
import { frameTimes, personBox } from "@/lib/reps";
import { createSquatAnalyzer, framing, FRAMING_TIP, inView, type Cue, type Framing, type LiveState, type SquatResult } from "@/lib/squat";
import { canCheck, EXERCISES, type WorkoutItem } from "@/lib/workouts";
import { DoneMark } from "@/components/done-mark";
import { Button, Logo } from "@/components/ui";
import { drawPose, fit, visibleBounds } from "./draw";
import { FormResult, type FormDone, type Shot, type Still } from "./form-result";
import { Intro } from "./intro";
import { keep, savedSet } from "./kept";
import { loadPoseLandmarker } from "./pose";
import { cameraProblem, Problem, type ProblemKind } from "./problem";
import { Result } from "./result";
import { compressVideo, formatMB, openFrames, VIDEO_MAX_S } from "./upload";

const SET_MS = 30_000;
const COUNTDOWN_MS = 3000;
const SETTLE_MS = 700; // whole body in view this long before the countdown starts
const CAMERA: MediaStreamConstraints = {
  audio: false,
  video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } },
};

type Step =
  | { kind: "opening" }
  | { kind: "loading" }
  | { kind: "compressing"; pct: number; from: number; to?: number } // to: the new size, once done
  | { kind: "frame"; framing: Framing }
  | { kind: "countdown"; n: number }
  | { kind: "live"; reps: number; cue: Cue | null; left: number; pct: number }
  | { kind: "coach"; frames: number }; // the AI coach is looking at still frames of a gym exercise
type Phase =
  | { name: "intro" }
  | { name: "camera"; step: Step }
  | { name: "problem"; kind: ProblemKind }
  | { name: "result"; result: SquatResult }
  | { name: "form"; result: FormDone };
type PoseRef = RefObject<Promise<PoseLandmarker> | null>;

// One model per visit: "Try again" reuses it instead of downloading and compiling it again.
const ensurePose = (ref: PoseRef) =>
  (ref.current ??= loadPoseLandmarker().catch((e) => {
    ref.current = null;
    throw e;
  }));

// away: the app is on another tab. Only a bar about the upload shows (on top of that tab's page), and the upload
// keeps being checked. onBusy: whether there's an upload being checked, or its result or problem not seen yet; the
// app keeps this mounted on its other tabs while there is. picked: a video of a set chosen on the Train tab, checked
// straight away, and the video of an expert doing that exercise. Its exercise, if not a squat, is measured on every
// frame here, then the AI coach gets the measurements and a few still frames.
// squat: in the app, an uploaded squat video is checked as this exercise (saved to Train's history, played back with its
// marks); the live camera test and the public squat page stay the squat check.
export function SquatCheck({ inApp, away, picked, squat, onBusy }: {
  inApp?: boolean; away?: boolean; picked?: { file: File; exercise: string; video?: string } | null; squat?: { key: string; video?: string }; onBusy?: (busy: boolean) => void;
}) {
  const [phase, setPhase] = useState<Phase>(picked ? { name: "camera", step: { kind: "loading" } } : { name: "intro" });
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ringRef = useRef<SVGCircleElement>(null);
  const pose: PoseRef = useRef(null);
  const clock = useRef(0); // the model's last timestamp: they must keep rising across runs, and a hidden upload runs ahead of real time
  const stop = useRef<(() => void) | null>(null);
  const [upload, setUpload] = useState<File | null>(picked?.file ?? null); // a video picked from the phone instead of the camera
  const [exercise, setExercise] = useState(picked && canCheck(picked.exercise) ? picked.exercise : null); // null: the squat check
  const [demo, setDemo] = useState(picked?.video); // the exercise done right, for the result
  const [hidden, setHidden] = useState(false); // an upload's full-screen view, hidden while it's checked in the background
  const hiddenNow = useRef(false); // the same, for the effect's frame pump
  const awayNow = useRef(false); // `away`, for the frame pump too
  const closeBtn = useRef<HTMLButtonElement>(null);
  const filming = phase.name === "camera";
  const hide = (v: boolean) => {
    hiddenNow.current = v;
    setHidden(v);
  };
  const job = !!upload && phase.name !== "intro"; // an upload being checked, or its result or problem
  const done = phase.name === "result" || phase.name === "form";
  const seen = !away && (phase.name === "problem" || (done && !hidden));
  useEffect(() => {
    awayNow.current = !!away;
  }, [away]);
  useEffect(() => {
    onBusy?.(job && !seen);
  }, [onBusy, job, seen]);

  function start() {
    setUpload(null);
    setExercise(null);
    hide(false);
    if (!navigator.mediaDevices?.getUserMedia) {
      setPhase({ name: "problem", kind: window.isSecureContext ? "unsupported" : "insecure" });
      return;
    }
    ensurePose(pose).catch(() => {}); // download while the permission prompt is up
    setPhase({ name: "camera", step: { kind: "opening" } });
  }

  function startUpload(file: File, ex: typeof exercise = null, video?: string) {
    setUpload(file);
    setExercise(ex);
    if (video) setDemo(video);
    hide(false);
    setPhase({ name: "camera", step: { kind: "loading" } });
  }
  function cancel() {
    hide(false);
    setPhase({ name: "intro" });
    if (exercise) router.push("/app/train"); // it was started there
  }
  const again = upload ? () => setPhase({ name: "intro" }) : start;

  useEffect(
    () => () => {
      pose.current?.then((p) => p.close(), () => {});
      pose.current = null;
    },
    [],
  );
  useEffect(() => {
    if (!hidden) closeBtn.current?.focus(); // back from the page: focus goes to the full-screen view
  }, [hidden]);

  // One camera (or uploaded video) session per visit to the camera phase. Cleanup stops the camera, loop and wake lock.
  useEffect(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!filming || !video || !canvas) return;
    let alive = true;
    let raf = 0;
    let stream: MediaStream | null = null;
    let lock: WakeLockSentinel | null = null;
    let url = "";
    let landmarker: PoseLandmarker | null = null;
    let retried = false;
    let mode: "frame" | "countdown" | "live" = "frame";
    let okSince = 0; // whole body seen since
    let lostSince = 0; // body lost during the countdown since
    let t0 = 0; // countdown or set start
    let lastFrame = -1;
    let reps = 0;
    let shown = "";
    let analyzer = createSquatAnalyzer({ recorded: !!upload });
    const abort = new AbortController();
    let reader: Awaited<ReturnType<typeof openFrames>> = null; // an upload's decoded frames
    let current: WrappedCanvas | null = null; // the newest of them
    let slept = false; // the phone was put away since: the browser may have taken back its video codecs
    const track: TrackFrame[] = []; // a gym exercise's set: the pose in each frame, measured once it's done
    const stills: Still[] = []; // and 4 small pictures a second, for the coach and the moments to fix
    let size = { width: 0, height: 0 }; // the frames', in pixels
    let source: Blob | null = null; // the video checked, played back with its marks on the result
    const shrink = document.createElement("canvas");
    let asked = false;
    const started = performance.now();
    const base = Math.max(started, clock.current + 1); // this run's timestamps start past the last run's

    const show = (step: Step) => {
      const key = JSON.stringify(step);
      if (alive && key !== shown) {
        shown = key;
        setPhase({ name: "camera", step });
      }
    };
    const leave = (next: Phase) => {
      if (!alive) return;
      alive = false;
      setPhase(next);
    };
    const finish = () => (exercise ? void ask(exercise) : leave({ name: "result", result: analyzer.result() }));
    // A gym exercise: measure every rep here, then send the coach the measurements and still frames of the moments
    // that matter. A video of a different exercise (lying down for a standing one) doesn't go to the coach.
    const ask = async (key: NonNullable<typeof exercise>) => {
      if (!alive || asked) return;
      asked = true;
      cancelAnimationFrame(raf);
      video.pause();
      if (!stills.length) return leave({ name: "problem", kind: "video" });
      const ex: Omit<WorkoutItem, "key" | "dose"> & { dose?: string; timed?: true } = EXERCISES[key];
      const seconds = Math.round(Math.max(0, lastFrame));
      const report = analyzeSet(key, track, size);
      const reps = ex.timed ? null : report.count;
      const item = { key, name: ex.name, muscles: ex.muscles, video: demo ?? ex.video, dose: ex.dose ?? "" };
      const set = { exercise: item, reps, seconds, report, clip: source, track, stills };
      // A result from the phone alone goes into Train's history too (it costs no AI call), then shows.
      const own = (result: FormDone) => {
        saveCheck({ ...savedSet(result), visible: result.visible, score: result.score, headline: result.headline, good: result.good, fixes: result.fixes, safety: result.safety, extra: result.extra })
          .then((id) => keep(id, result))
          .catch(() => {});
        leave({ name: "form", result });
      };
      if (report.wrong) {
        const short = ex.name.replace(/\s*\(.*\)$/, "").toLowerCase();
        const fixes = [report.wrong, `If it is ${short}, film it from the side with your whole body in view. If not, pick the exercise you did.`];
        return own({ ...set, visible: false, score: 0, headline: "Is that the right exercise?", good: [], fixes, safety: "", extra: [], shots: [] });
      }
      // Nobody in the video, or too short to judge (1 second made "1 rep, 65"): said here, without using up an AI check.
      const film = "Put your phone at hip height, from the side, with your whole body in view.";
      if (track.length < 10) return own({ ...set, visible: false, score: 0, headline: "Can't see your body", good: [], fixes: [film, "Film in good light, with only you in the picture."], safety: "", extra: [], shots: [] });
      if (seconds < 3) return own({ ...set, visible: false, score: 0, headline: "That video is too short", good: [], fixes: [ex.timed ? "Film at least 10 seconds of it." : "Film the whole set, at least 2 or 3 reps.", film], safety: "", extra: [], shots: [] });
      const shots = pickShots(report, stills, seconds);
      show({ kind: "coach", frames: shots.length });
      const frames = shots.map(({ url, label }) => ({ url, label }));
      const answer = await checkForm({ set: savedSet({ ...set, shots }), frames, findings: { score: report.score, notes: report.notes } }).catch(() => ({ error: "failed" as const }));
      if (!("error" in answer)) {
        const { id, ...verdict } = answer;
        const result = { ...verdict, ...set, shots };
        keep(id, result);
        return leave({ name: "form", result });
      }
      // No answer from the coach (or none left today): what the phone measured is still a result, without the coach's words.
      if ((answer.error === "failed" || answer.error === "limit") && report.score != null) {
        const headline = report.moments[0]?.label ?? (reps == null ? "Held right the whole time" : "Every rep measured right");
        return own({ ...set, visible: true, score: report.score, headline, good: [], fixes: report.moments.slice(0, 3).map((m) => m.fix), safety: "", extra: [], shots: [] });
      }
      leave({ name: "problem", kind: answer.error === "failed" ? "coach" : answer.error });
    };
    // Cropped to the person (a whole frame often shows them small), 384 px on the long side: plenty for the coach to
    // see form, and about 20 KB a picture.
    const still = (img: CanvasImageSource, w: number, h: number, box = { x0: 0, y0: 0, x1: 1, y1: 1 }) => {
      const [sx, sy, sw, sh] = [box.x0 * w, box.y0 * h, (box.x1 - box.x0) * w, (box.y1 - box.y0) * h];
      const k = Math.min(1, 384 / Math.max(sw, sh));
      shrink.width = Math.max(1, Math.round(sw * k));
      shrink.height = Math.max(1, Math.round(sh * k));
      shrink.getContext("2d")?.drawImage(img, sx, sy, sw, sh, 0, 0, shrink.width, shrink.height);
      return shrink.toDataURL("image/jpeg", 0.7);
    };
    stop.current = () => (mode === "live" ? finish() : leave({ name: "intro" }));

    // Checks the newest frame: an upload's decoded one, or the video element's (the camera, and uploads this
    // browser can't decode).
    const check = (now: number) => {
      const at = reader ? current?.timestamp : video.readyState >= 2 ? video.currentTime : undefined;
      if (!landmarker || at == null || at === lastFrame) return;
      lastFrame = at;
      // MediaPipe needs rising timestamps. Uploads use the video's own clock, so tempo stays right if playback stutters
      // or runs ahead while hidden; the camera uses real time.
      const ts = (clock.current = Math.max(base + (upload ? at * 1000 : now - started), clock.current + 1));
      const src = current ? { videoWidth: current.canvas.width, videoHeight: current.canvas.height } : video;
      let found;
      try {
        found = landmarker.detectForVideo(current?.canvas ?? video, ts);
      } catch {
        return recover();
      }
      const frame = found.landmarks[0] ? { image: found.landmarks[0], world: found.worldLandmarks[0] } : null;
      if (!current) video.style.objectFit = fit(video, canvas.clientWidth, canvas.clientHeight).contain ? "contain" : "cover";
      const bounds = upload ? undefined : visibleBounds(src, canvas); // a recording is checked whole, however it fits the screen
      let faults: LiveState["faults"] = { knees: false, torso: false };

      if (mode === "frame") {
        const fr = framing(frame, bounds);
        if (fr !== "ok") okSince = 0;
        else if (!okSince) okSince = ts;
        if (okSince && ts - okSince >= SETTLE_MS) {
          mode = "countdown";
          t0 = ts;
          lostSince = 0;
          analyzer = createSquatAnalyzer(); // the countdown frames calibrate "standing"
        } else show({ kind: "frame", framing: fr });
      } else if (mode === "countdown") {
        if (inView(framing(frame, bounds))) lostSince = 0;
        else if (!lostSince) lostSince = ts;
        if (lostSince && ts - lostSince > 600) {
          mode = "frame"; // stepped out: start over
          okSince = 0;
        } else if (ts - t0 >= COUNTDOWN_MS) {
          mode = "live";
          t0 = ts;
          analyzer.start(ts);
        } else analyzer.push(frame, ts, bounds);
      }
      if (mode === "countdown") show({ kind: "countdown", n: Math.ceil((COUNTDOWN_MS - (ts - t0)) / 1000) });
      if (mode === "live") {
        let s: LiveState | null = null;
        if (exercise) {
          size = { width: src.videoWidth, height: src.videoHeight };
          if (frame?.world) track.push({ t: at * 1000, image: frame.image, world: frame.world });
          if (!stills.length || at * 1000 - stills[stills.length - 1].t >= 250) {
            const box = frame ? personBox(frame.image) : { x0: 0, y0: 0, x1: 1, y1: 1 };
            stills.push({ t: at * 1000, url: still(current?.canvas ?? video, src.videoWidth, src.videoHeight, box), box });
          }
        } else {
          s = analyzer.push(frame, ts, bounds);
          faults = s.faults;
          if (s.reps > reps) navigator.vibrate?.(15);
          reps = s.reps;
        }
        const elapsed = ts - t0;
        const limit = upload ? (reader ? reader.end : Math.min(video.duration || Infinity, VIDEO_MAX_S)) * 1000 : SET_MS;
        ringRef.current?.style.setProperty("stroke-dashoffset", String(Math.max(0, 1 - elapsed / limit)));
        if (elapsed >= limit) return finish();
        show({ kind: "live", reps, cue: s?.cue ?? null, left: Math.ceil((limit - elapsed) / 1000), pct: Math.floor((elapsed / limit) * 100) });
      }
      const bad = new Set([...(faults.knees ? [23, 24, 25, 26, 27, 28, 31, 32] : []), ...(faults.torso ? [11, 12, 23, 24] : [])]);
      drawPose(canvas, src, frame?.image ?? null, bad, current?.canvas);
    };
    const loop = (now: number) => {
      if (!alive || !landmarker) return;
      raf = requestAnimationFrame(loop);
      check(now);
    };

    // An upload's frames are checked one by one, none skipped. With its view up they go out in real time, like
    // playback; hidden or on another tab, one per screen refresh, which is faster.
    const play = async (r: NonNullable<typeof reader>) => {
      const tick = () => new Promise<number>(requestAnimationFrame);
      const unseen = () => hiddenNow.current || awayNow.current;
      let zero = performance.now(); // when the video's 0 s was on screen
      let failedAt = -2;
      let fails = 0;
      for (;;) {
        try {
          // After a failure, from the last frame checked (check() skips it the second time round).
          for await (const f of r.frames(Math.max(0, lastFrame))) {
            const at = f.timestamp * 1000;
            let now = await tick();
            // No landmarker while recover() rebuilds it on the CPU: wait, so no frame goes unchecked.
            while (alive && (!landmarker || (!unseen() && now < zero + at))) now = await tick();
            if (!alive) return;
            // Hidden, or back from another app: go on from this frame instead of rushing to catch up.
            if (unseen() || now > zero + at + 250) zero = now - at;
            current = f;
            check(now);
          }
          return finish();
        } catch {
          if (!alive) return;
          // A decoder the browser took back while the phone was put away fails once and goes on with a new one; only
          // a failure that keeps coming back at the same frame is the video's.
          fails = lastFrame === failedAt ? fails + 1 : 1;
          failedAt = lastFrame;
          if (fails > 2) return leave({ name: "problem", kind: "video" });
        }
      }
    };

    // Some GPUs pass setup and then fail mid-run: rebuild once on the CPU.
    const recover = () => {
      cancelAnimationFrame(raf);
      if (retried) return leave({ name: "problem", kind: "model" });
      retried = true;
      landmarker?.close();
      landmarker = null;
      pose.current = loadPoseLandmarker("CPU");
      pose.current.then(
        (p) => {
          landmarker = p;
          if (alive && !reader) raf = requestAnimationFrame(loop);
        },
        () => {
          pose.current = null;
          leave({ name: "problem", kind: "model" });
        },
      );
    };

    (async () => {
      video.muted = true;
      if (upload) {
        ensurePose(pose).catch(() => {}); // download the model while the video compresses
        const squeeze = () => {
          slept = false;
          return compressVideo(upload, (p) => show({ kind: "compressing", pct: Math.round(p * 100), from: upload.size }), abort.signal).catch(() => null);
        };
        let clip = await squeeze();
        if (!clip && slept && alive) clip = await squeeze(); // the phone was put away part-way: start it again
        if (!alive) return;
        clip ??= upload; // it can't be re-encoded here: the model reads the original
        source = clip;
        if (clip !== upload) {
          show({ kind: "compressing", pct: 100, from: upload.size, to: clip.size });
          await new Promise((r) => setTimeout(r, 1500)); // long enough to read the new size
          if (!alive) return;
        }
        reader = (await openFrames(clip)) ?? (clip !== upload ? await openFrames(upload) : null);
        if (!alive) return reader?.close();
        if (!reader) {
          url = URL.createObjectURL(clip); // played locally
          video.src = url;
          video.onended = finish;
          video.onerror = () => leave({ name: "problem", kind: "video" });
        }
      } else {
        let s: MediaStream;
        try {
          s = await navigator.mediaDevices.getUserMedia(CAMERA);
        } catch (e) {
          return leave({ name: "problem", kind: cameraProblem(e) });
        }
        if (!alive) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        s.getVideoTracks()[0]?.addEventListener("ended", () => leave({ name: "problem", kind: "stopped" }));
        video.srcObject = s;
        await video.play().catch(() => {});
      }
      show({ kind: "loading" });
      try {
        landmarker = await ensurePose(pose);
        // An upload is counted from its first frame, so the model starts afresh: what it tracked last time (a check
        // cut off mid-squat, say) would skew the first frames. setOptions rebuilds its graph.
        if (upload) await landmarker.setOptions({ runningMode: "VIDEO" });
      } catch {
        return leave({ name: "problem", kind: "model" });
      }
      if (!alive) return;
      if (upload) {
        // No framing or countdown: the analyzer waits until it sees standing, then counts.
        mode = "live";
        t0 = base;
        analyzer.start(base);
        if (reader) void play(reader);
        else {
          try {
            await video.play();
          } catch {
            return leave({ name: "problem", kind: "video" });
          }
        }
      } else show({ kind: "frame", framing: "none" });
      // Nobody touches the phone for 30 s, so keep the screen from dimming or locking.
      navigator.wakeLock?.request("screen").then(
        (l) => {
          lock = l;
          if (!alive) l.release().catch(() => {});
        },
        () => {},
      );
      if (!reader) raf = requestAnimationFrame(loop); // an upload's frames are checked by play()
    })();

    const onHide = () => {
      if (!document.hidden) return;
      slept = true;
      if (!upload) stop.current?.(); // the camera stops; an upload just pauses while the phone is away
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeBtn.current?.click();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("keydown", onKey);
    return () => {
      alive = false;
      abort.abort();
      reader?.close();
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
      video.onended = video.onerror = null;
      if (url) {
        video.removeAttribute("src");
        URL.revokeObjectURL(url);
      }
      lock?.release().catch(() => {});
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("keydown", onKey);
      stop.current = null;
    };
  }, [filming, upload, exercise, demo]);

  const step = phase.name === "camera" ? phase.step : null;
  const result = phase.name === "result" ? phase.result : null;
  const form = phase.name === "form" ? phase.result : null;
  const name = exercise && EXERCISES[exercise].name;
  const text = jobText(step, result, form, name);
  // On another tab only the bar shows. While an upload is checked, the full-screen view below stays mounted, hidden.
  const bar = away && job && <JobBar text={text} done={done} problem={phase.name === "problem"} onOpen={() => hide(!done)} />;
  if (phase.name === "problem") {
    // Try again checks the same video again: a phone put away for long can still break a check.
    const retry = phase.kind === "limit" || phase.kind === "locked" ? undefined : upload && (phase.kind === "video" || phase.kind === "coach") ? () => startUpload(upload, exercise) : again;
    const back = exercise ? () => router.push("/app/train") : () => setPhase({ name: "intro" });
    return away ? bar : <Problem kind={phase.kind} onRetry={retry} onBack={back} />;
  }
  if (result && (away || !hidden)) return away ? bar : <Result result={result} onAgain={again} inApp={inApp} />;
  if (form && (away || !hidden)) return away ? bar : <FormResult result={form} onAgain={(file) => startUpload(file, exercise)} />;

  const squatKey = squat && canCheck(squat.key) ? squat.key : null;
  const card = phase.name !== "intro" && <VideoCard text={text} done={done} live={step?.kind === "live"} inApp={inApp} onShow={() => hide(false)} onCancel={cancel} />;
  const intro = !away && (!step || hidden) && (exercise ? (
    card && (
      <div className="mx-auto w-full max-w-md flex-1">
        <Logo />
        <h1 className="mt-10 text-[32px] leading-tight">Form check</h1>
        <p className="mt-2 text-lg text-ink-2">{name}</p>
        {card}
      </div>
    )
  ) : (
    <Intro onStart={start} onUpload={squatKey ? (file) => startUpload(file, squatKey, squat?.video) : startUpload} saves={!!squatKey} job={card} />
  ));
  if (!step) return intro;
  const live = step.kind === "live";
  const ring = live && !exercise && <RepRing reps={step.reps} left={step.left} ring={ringRef} />;
  return (
    <>
      {intro}
      {bar}
      <section aria-label={exercise ? "Form check" : "Squat check"} className={`fixed inset-0 z-50 overflow-hidden bg-ink text-paper ${hidden || away ? "hidden" : ""}`}>
        <div className={`absolute inset-0 ${upload ? "" : "-scale-x-100"}`}>
          <video ref={videoRef} playsInline muted aria-hidden="true" className="size-full object-cover" />
          <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 size-full" />
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-ink/70 to-transparent" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-60 bg-gradient-to-t from-ink/80 to-transparent" />

        {!upload && (step.kind === "loading" || step.kind === "frame" || step.kind === "countdown") && (
          <Guide ok={step.kind === "countdown" || (step.kind === "frame" && step.framing === "ok")} />
        )}

        <div className="absolute inset-x-0 top-0 flex items-start justify-between p-4 pt-[max(1rem,env(safe-area-inset-top))] sm:p-6">
          {/* An upload's back and close buttons only hide this view: checking goes on, with a card on the page. */}
          {upload ? (
            <button onClick={() => hide(true)} aria-label="Back" className={ROUND}>
              <ArrowLeft size={22} weight="bold" aria-hidden="true" />
            </button>
          ) : (
            ring || <span />
          )}
          {upload && ring}
          <button
            ref={closeBtn}
            autoFocus
            onClick={upload ? () => hide(true) : () => (stop.current ? stop.current() : setPhase({ name: "intro" }))}
            aria-label={upload ? "Hide video" : live ? "Stop and see results" : "Close camera"}
            className={ROUND}
          >
            {live && !upload ? <Stop size={18} weight="fill" aria-hidden="true" /> : <X size={22} weight="bold" aria-hidden="true" />}
            {live && !upload && "Stop"}
          </button>
        </div>

        {step.kind === "opening" && (
          <div role="status" className="pointer-events-none absolute inset-0 grid place-content-center p-8 text-center">
            <CircleNotch size={32} aria-hidden="true" className="mx-auto motion-safe:animate-spin" />
            <p className="mt-4 text-xl font-bold">Opening your camera</p>
            <p className="mt-1 text-paper/70">Allow camera access if your browser asks.</p>
          </div>
        )}

        {step.kind === "compressing" && (
          <div className="pointer-events-none absolute inset-0 grid place-content-center p-8 text-center">
            {step.to ? <DoneMark size={44} className="mx-auto" /> : <CircleNotch size={32} aria-hidden="true" className="mx-auto motion-safe:animate-spin" />}
            <div role="status">
              <p className="mt-4 text-xl font-bold">{step.to ? "Video compressed" : "Compressing your video"}</p>
              <p className="mt-2 whitespace-nowrap text-3xl font-extrabold tracking-tight tnum [font-stretch:112.5%]">
                {formatMB(step.from)} → {step.to ? formatMB(step.to) : "10 MB"}
              </p>
            </div>
            {!step.to && (
              <div aria-hidden="true" className="mx-auto mt-4 h-1.5 w-48 overflow-hidden rounded-full bg-paper/20">
                <div className="h-full rounded-full bg-volt" style={{ width: `${step.pct}%` }} />
              </div>
            )}
            <p className="mt-3 text-paper/70 tnum">{step.to ? "Same picture, smaller file" : `${step.pct}%`}</p>
          </div>
        )}

        {step.kind === "coach" && (
          <div role="status" className="pointer-events-none absolute inset-0 grid place-content-center p-8 text-center">
            <CircleNotch size={32} aria-hidden="true" className="mx-auto motion-safe:animate-spin" />
            <p className="mt-4 text-xl font-bold">Your AI coach is looking at your form</p>
            <p className="mt-1 text-paper/70">{step.frames} still frames from your set.</p>
          </div>
        )}

        {step.kind === "countdown" && (
          <div className="absolute inset-0 grid place-items-center">
            <p aria-live="assertive" className="text-center [text-shadow:0_4px_30px_rgb(20_22_26/0.6)]">
              <span className="block text-xl font-bold">Get ready</span>
              <span key={step.n} className="block animate-pop text-[150px] font-extrabold leading-none tnum [font-stretch:112.5%] sm:text-[200px]">
                {step.n}
              </span>
            </p>
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center px-6 pb-[max(2rem,env(safe-area-inset-bottom))] text-center sm:pb-10">
          {step.kind === "loading" && <Loading />}
          {step.kind === "frame" && (
            <>
              <p aria-live="polite" className={`rounded-full px-6 py-3 text-xl font-extrabold tracking-tight [font-stretch:112.5%] sm:text-2xl ${step.framing === "ok" ? "bg-volt text-ink" : "bg-paper text-ink"}`}>
                {FRAMING_TIP[step.framing]}
              </p>
              <p className="mt-3 text-paper/80">Stand 2 to 3 m back, facing the phone. It starts on its own.</p>
            </>
          )}
          {live && exercise && (
            <p role="status" className="inline-flex items-center gap-3 rounded-full bg-ink/70 px-5 py-3 font-semibold backdrop-blur tnum">
              Finding your reps · {step.pct}%
            </p>
          )}
          {live && !exercise && (
            <div aria-live="polite" aria-atomic="true" className="flex min-h-16 items-end justify-center">
              {step.cue && (
                <p
                  key={step.cue.text}
                  className={`inline-flex animate-pop items-center gap-3 rounded-full px-6 py-3 text-2xl font-extrabold leading-tight tracking-tight shadow-lg [font-stretch:112.5%] sm:text-4xl ${step.cue.tone === "good" ? "bg-volt text-ink" : "bg-paper text-ink"}`}
                >
                  {step.cue.tone === "fix" && <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-alert" />}
                  {step.cue.text}
                </p>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

// What the coach looks at: each fault's worst moment (the most costly 4), then both ends of the cleanest rep and the
// rest (a rep's far end is the top when the video starts at the bottom), 8 at most, each labelled with when it is and
// what was measured there. Evenly spread for a hold or carry.
function pickShots(report: SetReport, stills: Still[], seconds: number): Shot[] {
  const want: [number, string][] = report.moments.slice(0, 4).map((m) => [m.t, `${m.rep ? `rep ${m.rep}` : m.rep === null ? "a half rep" : "the hold"}, measured: ${m.label.toLowerCase()} (${m.detail})`]);
  const best = report.best == null ? null : report.reps[report.best];
  if (best) want.push([best.far, `rep ${best.n}, the ${report.bestClean ? "cleanest" : "closest to right"}`], [Math.max(0, best.start - 300), `rep ${best.n}, starting`]);
  for (const r of report.reps) if (r.n != null) want.push([r.far, `rep ${r.n}`], [Math.max(0, r.start - 300), `rep ${r.n}, starting`]);
  if (!report.reps.length) for (const t of frameTimes([], seconds * 1000)) want.push([t, "the set"]);
  const shots = new Map<number, Shot>();
  for (const [t, what] of want) {
    const s = stills[nearestAt(stills, t)];
    if (shots.size < 8 && !shots.has(s.t)) shots.set(s.t, { ...s, label: `${clock(s.t)}, ${what}` });
  }
  return [...shots.values()].sort((a, b) => a.t - b.t);
}

const ROUND =
  "inline-flex h-12 min-w-12 items-center justify-center gap-2 rounded-full bg-ink/55 px-4 font-semibold backdrop-blur transition hover:bg-ink/75 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper";

const repsText = (n: number) => `${n} ${n === 1 ? "rep" : "reps"}`;

type JobText = [string, string, number | null];
// What an upload's check is up to, for its card and for the bar on the app's other tabs: title, detail, % done.
// name: the gym exercise the AI coach checks, if it's not the squat check.
function jobText(step: Step | null, result: SquatResult | null, form: FormDone | null, name: string | null): JobText {
  if (form) return ["Your form check is ready", form.visible ? `${name} · form score ${form.score}` : `${name} · ${form.report.wrong ? "is it the right exercise?" : "see how to film it"}`, null];
  if (result) return ["Your squat check is ready", result.reps ? `${repsText(result.reps)} · live score ${result.score}` : "No full reps this time", null];
  if (step?.kind === "coach") return ["Your AI coach is looking", `${name} · ${step.frames} still frames`, null];
  if (step?.kind === "live") return name ? ["Checking your form", `${name} · finding your reps`, step.pct] : ["Checking your squats", `${repsText(step.reps)} so far`, step.pct];
  if (step?.kind === "compressing") return [step.to ? "Video compressed" : "Compressing your video", `${formatMB(step.from)} → ${step.to ? formatMB(step.to) : "10 MB"}`, step.pct];
  return ["Getting your video ready", "A few seconds", null];
}

// On the app's other tabs, on top of the page: what the upload's check is up to, and the way back to it.
function JobBar({ text, done, problem, onOpen }: { text: JobText; done: boolean; problem: boolean; onOpen: () => void }) {
  const [title, detail, pct] = problem ? ["We couldn't check your video", "Tap to see why and try again", null] : text;
  return (
    <Link href="/app/train/workout-check" onClick={onOpen}
      className="relative mb-5 flex animate-rise items-center gap-3 overflow-hidden rounded-2xl bg-ink p-3 pr-4 text-paper transition active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
      {done ? (
        <DoneMark size={36} className="shrink-0" />
      ) : (
        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-paper/10">
          {problem ? <VideoCameraSlash size={18} aria-hidden="true" /> : <CircleNotch size={18} aria-hidden="true" className="motion-safe:animate-spin" />}
        </span>
      )}
      <span role="status" className="min-w-0 flex-1">
        <span className="block truncate font-semibold">{title}</span>
        <span className="block truncate text-sm text-paper/70 tnum">{detail}</span>
      </span>
      {pct != null ? <span className="font-semibold tnum">{pct}%</span> : <ArrowRight size={18} weight="bold" aria-hidden="true" />}
      {pct != null && (
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1 bg-paper/15">
          <span className="block h-full bg-volt transition-[width]" style={{ width: `${pct}%` }} />
        </span>
      )}
    </Link>
  );
}

// An upload being checked while its full-screen view is hidden, in place of the intro's buttons; then the way to its result.
function VideoCard({ text, done, live, inApp, onShow, onCancel }: { text: JobText; done: boolean; live: boolean; inApp?: boolean; onShow: () => void; onCancel: () => void }) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Focus comes here from the hidden view's buttons; centred, so the app's tab bar can't cover the card.
    card.current?.scrollIntoView({ block: "center" });
    card.current?.focus({ preventScroll: true });
  }, []);
  const [title, detail, pct] = text;
  return (
    <div ref={card} tabIndex={-1} className="mt-8 rounded-3xl border border-line p-5 outline-none">
      <div className="flex items-center gap-4">
        {done ? (
          <DoneMark size={44} className="shrink-0" />
        ) : (
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-mist">
            <CircleNotch size={22} aria-hidden="true" className="motion-safe:animate-spin" />
          </span>
        )}
        <div role="status" className="min-w-0 flex-1">
          <p className="font-bold">{title}</p>
          <p className="text-sm text-ink-2 tnum">{detail}</p>
        </div>
        {pct != null && <p className="font-semibold tnum">{pct}%</p>}
      </div>
      {pct != null && (
        <div aria-hidden="true" className="mt-4 h-2 overflow-hidden rounded-full bg-mist">
          <div className="h-full rounded-full bg-volt transition-[width]" style={{ width: `${pct}%` }} />
        </div>
      )}
      {done ? (
        <Button size="lg" className="mt-5 w-full" onClick={onShow}>
          See results <ArrowRight size={18} weight="bold" aria-hidden="true" />
        </Button>
      ) : (
        <>
          <div className="mt-5 flex gap-3">
            {live && (
              <Button variant="ink" className="flex-1" onClick={onShow}>
                <Play size={16} weight="fill" aria-hidden="true" /> Watch
              </Button>
            )}
            <Button variant="ghost" className="flex-1" onClick={onCancel}>
              <X size={16} weight="bold" aria-hidden="true" /> Cancel
            </Button>
          </div>
          <p className="mt-3 text-center text-xs text-ink-3">
            {inApp ? "It keeps going while you use the rest of the app." : "Keep this page open till it's done."}
          </p>
        </>
      )}
    </div>
  );
}

// Corner brackets where the body should be; they turn volt once all of it is in view.
function Guide({ ok }: { ok: boolean }) {
  const corners = ["left-0 top-0 rounded-tl-3xl border-l-4 border-t-4", "right-0 top-0 rounded-tr-3xl border-r-4 border-t-4", "bottom-0 left-0 rounded-bl-3xl border-b-4 border-l-4", "bottom-0 right-0 rounded-br-3xl border-b-4 border-r-4"];
  return (
    <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 aspect-[1/2] h-[70%] max-w-[86%] -translate-x-1/2 -translate-y-1/2">
      {corners.map((c) => (
        <span key={c} className={`absolute size-11 transition-colors duration-300 ${c} ${ok ? "border-volt" : "border-paper/60"}`} />
      ))}
    </div>
  );
}

function RepRing({ reps, left, ring }: { reps: number; left: number; ring: RefObject<SVGCircleElement | null> }) {
  return (
    <div className="flex flex-col items-center">
      <div className="relative grid size-28 place-items-center sm:size-36">
        <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 -rotate-90">
          <circle cx="50" cy="50" r="45" fill="rgb(20 22 26 / 0.5)" stroke="rgb(255 255 255 / 0.18)" strokeWidth="6" />
          {/* Filled by the camera loop as the 30 s run out */}
          <circle ref={ring} cx="50" cy="50" r="45" fill="none" stroke="#c6f432" strokeWidth="6" pathLength={1} strokeDasharray="1" strokeDashoffset="1" />
        </svg>
        <p aria-live="polite" aria-atomic="true" className="relative">
          <span key={reps} className="block animate-pop text-5xl font-extrabold leading-none tracking-tight tnum [font-stretch:112.5%] sm:text-6xl">
            {reps}
          </span>
          <span className="mt-1 block text-[11px] font-semibold uppercase tracking-[0.16em] text-paper/70">{reps === 1 ? "rep" : "reps"}</span>
        </p>
      </div>
      <p className="mt-2 text-sm font-semibold text-paper/80 tnum">
        <span className="sr-only">Time left </span>0:{String(left).padStart(2, "0")}
      </p>
    </div>
  );
}

function Loading() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(id);
  }, []);
  return (
    <div role="status">
      <p className="inline-flex items-center gap-3 rounded-full bg-ink/70 px-5 py-3 font-semibold backdrop-blur">
        <CircleNotch size={20} aria-hidden="true" className="motion-safe:animate-spin" /> Getting the pose model ready
      </p>
      {slow && <p className="mt-3 text-sm text-paper/80">Still going. It&apos;s a one-time download of about 9 MB.</p>}
    </div>
  );
}
