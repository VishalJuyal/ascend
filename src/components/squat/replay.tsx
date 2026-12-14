"use client";

import { Pause, Play, SpeakerHigh, SpeakerSlash, Star } from "@phosphor-icons/react";
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { clock, nearestAt, type RepReport, type TrackFrame } from "@/lib/form";
import { coachVoice } from "@/lib/voice";
import { drawPose } from "./draw";

/** A fault at one moment of the set: measured by the phone, or seen by the AI coach in a still frame (coach). */
export type Mark = { t: number; rep: number | null; label: string; fix: string; detail: string; joints: number[]; coach: boolean };
export type ReplayHandle = { watch: (t: number) => void; best: () => void };

const canSpeak = () => typeof speechSynthesis !== "undefined";
// The phone's own voice: free, and works offline. then: once it's done (or should be: Safari doesn't always say).
function say(text: string, then?: () => void) {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voice = coachVoice(speechSynthesis.getVoices());
  if (voice) u.voice = voice;
  u.lang = voice?.lang.replace("_", "-") ?? "en-US";
  let done = false;
  const next = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    then?.();
  };
  const timer = setTimeout(next, 1500 + text.length * 75);
  u.onend = u.onerror = next;
  speechSynthesis.speak(u);
}
const spoken = (m: Mark) => `${m.rep ? `Rep ${m.rep}. ` : ""}${m.label}. ${m.fix}`;

// The member's own set, played back on the phone with their pose on it: in a rep with a fault, the joints at fault
// are red; everything else is volt. With the coach's voice on, it stops at each fault the first time and says how to
// fix it. A rep on the timeline plays that rep slowly; "Best rep" loops the cleanest one, with volt dots.
export function Replay({ ref, clip, track, reps, marks, best, bestClean }: {
  ref?: Ref<ReplayHandle>; clip: Blob; track: TrackFrame[]; reps: RepReport[]; marks: Mark[]; best: RepReport | null; bestClean: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const head = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLElement>(null);
  const [length, setLength] = useState(Math.max(1, track.at(-1)?.t ?? 1)); // ms
  const [playing, setPlaying] = useState(false);
  const [slow, setSlow] = useState(false);
  const [voice, setVoice] = useState(true);
  const [looping, setLooping] = useState(false); // the best rep, over and over
  const [label, setLabel] = useState<{ text: string; tone: "fault" | "ok" | "best" } | null>(null);
  // For the frame loop, which outlives renders. said: marks already spoken; last: the time drawn last; turn: bumped to
  // cancel a voice's pending "go on playing".
  const now = useRef({ voice: true, looping: false, said: new Set<number>(), last: 0, turn: 0, talking: false, unlocked: false });
  const pct = (ms: number) => `${Math.min(100, Math.max(0, (ms / length) * 100))}%`;

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const url = URL.createObjectURL(clip); // played on the phone: the video never leaves it
    v.src = url;
    return () => {
      v.removeAttribute("src");
      URL.revokeObjectURL(url);
      if (canSpeak()) speechSynthesis.cancel();
    };
  }, [clip]);

  useEffect(() => {
    const v = video.current;
    const c = canvas.current;
    if (!v || !c) return;
    const s = now.current;
    const draw = () => {
      const t = v.currentTime * 1000;
      if (s.looping && best && t > best.end + 400) v.currentTime = Math.max(0, best.start - 400) / 1000;
      // The coach: the first time a fault comes up, stop there and say it, then go on.
      if (s.voice && !s.looping && !v.paused && t >= s.last && canSpeak()) {
        const k = marks.findIndex((m, i) => !s.said.has(i) && m.t >= s.last - 40 && m.t <= t + 40);
        if (k >= 0) {
          s.said.add(k);
          v.pause();
          s.talking = true;
          const turn = ++s.turn;
          say(spoken(marks[k]), () => {
            if (s.turn !== turn) return;
            s.talking = false;
            v.play().catch(() => {});
          });
        }
      }
      s.last = t;
      const i = track.length ? nearestAt(track, t) : -1;
      const pose = i >= 0 && Math.abs(track[i].t - t) < 200 ? track[i].image : null;
      const rep = s.looping ? null : reps.find((r) => t >= r.start - 250 && t <= r.end + 250);
      const bad = new Set(rep?.faults.flatMap((m) => m.joints));
      if (!s.looping) for (const m of marks) if ((m.coach || m.rep === 0) && Math.abs(m.t - t) < 700) m.joints.forEach((j) => bad.add(j));
      drawPose(c, v, pose, bad, undefined, { whole: true, good: s.looping });
      head.current?.style.setProperty("left", `${Math.min(100, (t / length) * 100)}%`);
      const next = s.looping
        ? { text: bestClean ? "Your best rep · do every rep like this" : "Your closest rep to right", tone: "best" as const }
        : rep && { text: `${rep.n ? `Rep ${rep.n}` : "Half rep"}${rep.faults[0] ? ` · ${rep.faults[0].label}` : " · looks right"}`, tone: rep.faults.length ? ("fault" as const) : ("ok" as const) };
      setLabel((l) => (l?.text === next?.text ? l : next || null));
    };
    let id = 0;
    const frames = "requestVideoFrameCallback" in v;
    const loop = () => {
      draw();
      id = frames ? v.requestVideoFrameCallback(loop) : requestAnimationFrame(loop);
    };
    loop();
    // A paused video presents no new frames: draw after a seek or a resize too.
    v.addEventListener("seeked", draw);
    v.addEventListener("loadeddata", draw);
    window.addEventListener("resize", draw);
    return () => {
      if (frames) v.cancelVideoFrameCallback(id);
      else cancelAnimationFrame(id);
      v.removeEventListener("seeked", draw);
      v.removeEventListener("loadeddata", draw);
      window.removeEventListener("resize", draw);
    };
  }, [track, reps, marks, best, bestClean, length]);

  // The phone allows speech once a tap has started it: an empty line in the first tap.
  const unlock = () => {
    if (now.current.unlocked || !canSpeak()) return;
    now.current.unlocked = true;
    speechSynthesis.speak(new SpeechSynthesisUtterance(""));
  };
  const hush = () => {
    now.current.turn++;
    now.current.talking = false;
    if (canSpeak()) speechSynthesis.cancel();
  };
  const rate = (r: number) => {
    if (video.current) video.current.playbackRate = r;
  };
  const watch = (t: number) => {
    const v = video.current;
    if (!v) return;
    hush();
    unlock();
    setLooping(false);
    now.current.looping = false;
    const from = Math.max(0, t - 1500);
    marks.forEach((m, i) => m.t >= from && now.current.said.delete(i));
    now.current.last = from;
    v.currentTime = from / 1000;
    setSlow(true);
    rate(0.5);
    box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    v.play().catch(() => {});
  };
  const loopBest = () => {
    const v = video.current;
    if (!v || !best) return;
    hush();
    unlock();
    if (looping) {
      setLooping(false);
      now.current.looping = false;
      return v.pause();
    }
    setLooping(true);
    now.current.looping = true;
    setSlow(false);
    rate(1);
    v.currentTime = Math.max(0, best.start - 400) / 1000;
    box.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    if (voice && canSpeak()) say(bestClean ? "Your best rep. Do every rep like this." : "Your closest rep to right.");
    v.play().catch(() => {});
  };
  useImperativeHandle(ref, () => ({ watch, best: loopBest }));

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (!v.paused || now.current.talking) {
      hush();
      return v.pause();
    }
    unlock();
    if (v.ended || v.currentTime * 1000 >= length - 150) {
      v.currentTime = 0;
      now.current.said.clear();
      now.current.last = 0;
    }
    v.play().catch(() => {});
  };
  const toggleVoice = () => {
    const talking = now.current.talking;
    if (voice) hush();
    setVoice(!voice);
    now.current.voice = !voice;
    if (talking) video.current?.play().catch(() => {}); // it was waiting for the voice
  };

  return (
    <section ref={box} aria-label="Your set, played back" className="mt-6 overflow-hidden rounded-3xl bg-ink text-paper">
      <div className="relative h-[min(70vh,34rem)] w-full">
        <video ref={video} playsInline muted preload="auto" aria-hidden="true" className="absolute inset-0 size-full object-contain"
          onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onLoadedMetadata={(e) => setLength(Math.max(1, e.currentTarget.duration * 1000))} />
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
        {label && (
          <p className={`absolute left-3 top-3 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-bold shadow-lg ${label.tone === "fault" ? "bg-paper text-ink" : "bg-volt text-ink"}`}>
            {label.tone === "fault" && <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-alert" />}
            <span className="truncate">{label.text}</span>
          </p>
        )}
      </div>
      <div className="p-4">
        <div className="relative h-8">
          <div aria-hidden="true" className="absolute inset-x-0 top-3 h-2 rounded-full bg-paper/15" />
          {reps.map((r) => (
            <button key={r.start} onClick={() => watch(r.far)} style={{ left: pct(r.start), width: pct(r.end - r.start) }}
              aria-label={`Watch ${r.n ? `rep ${r.n}` : "the half rep"} at ${clock(r.start)}: ${r.faults.length ? r.faults.map((m) => m.label).join(", ") : "looks right"}`}
              className={`absolute top-1.5 h-5 min-w-2 rounded-md transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper ${r.faults.length ? "bg-alert" : "bg-volt"}`} />
          ))}
          <span ref={head} aria-hidden="true" className="pointer-events-none absolute top-0 h-8 w-1 -translate-x-1/2 rounded-full bg-paper shadow" />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <button onClick={toggle} className={`${PILL} bg-volt text-ink hover:bg-volt/90`}>
            {playing ? <Pause size={18} weight="fill" aria-hidden="true" /> : <Play size={18} weight="fill" aria-hidden="true" />}
            {playing ? "Pause" : voice && canSpeak() && marks.length ? "Play with coach" : "Play"}
          </button>
          <button onClick={() => (setSlow(!slow), rate(slow ? 1 : 0.5))} aria-pressed={slow} className={`${PILL} ${slow ? "bg-paper text-ink" : "bg-paper/10 hover:bg-paper/20"}`}>
            0.5×<span className="sr-only"> speed</span>
          </button>
          {canSpeak() && (
            <button onClick={toggleVoice} aria-pressed={voice} aria-label="Coach voice" className={`${PILL} ${voice ? "bg-paper text-ink" : "bg-paper/10 hover:bg-paper/20"}`}>
              {voice ? <SpeakerHigh size={18} weight="bold" aria-hidden="true" /> : <SpeakerSlash size={18} weight="bold" aria-hidden="true" />}
            </button>
          )}
          {best && (
            <button onClick={loopBest} aria-pressed={looping} className={`${PILL} ${looping ? "bg-paper text-ink" : "bg-paper/10 hover:bg-paper/20"}`}>
              <Star size={18} weight={looping ? "fill" : "bold"} aria-hidden="true" /> Best rep
            </button>
          )}
        </div>
        <p className="mt-3 text-sm text-paper/70">
          {marks.length ? "Red: the joints at fault, in each rep that has it. Tap a rep to watch it slowly." : reps.length ? "Every rep looked right. Tap a rep to watch it slowly." : "The pose your phone tracked, frame by frame."}
        </p>
      </div>
    </section>
  );
}

const PILL = "inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full px-4 font-semibold transition active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-paper";
