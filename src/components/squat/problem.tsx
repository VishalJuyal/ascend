"use client";

import { Browser, Camera, CameraSlash, Clock, VideoCameraSlash, LockSimple, WifiSlash, type Icon } from "@phosphor-icons/react";
import { useEffect, useRef } from "react";
import { Button, Logo } from "@/components/ui";

export type ProblemKind = "denied" | "nocamera" | "busy" | "unsupported" | "insecure" | "model" | "stopped" | "video" | "coach" | "limit" | "locked";

const COPY: Record<ProblemKind, { icon: Icon; title: string; body: string; steps?: [string, string][] }> = {
  denied: {
    icon: CameraSlash,
    title: "Camera access is off",
    body: "The check needs your camera to see you move. The video stays on your device.",
    steps: [
      ["iPhone", "in Safari, tap aA in the address bar, then Website Settings, then set Camera to Allow."],
      ["Android", "tap the icon left of the address, then Permissions, then turn on Camera."],
      ["Laptop", "click the camera icon in the address bar and choose Allow."],
    ],
  },
  nocamera: { icon: CameraSlash, title: "No camera found", body: "Open this page on your phone, or plug in a webcam and try again." },
  busy: { icon: Camera, title: "Your camera is busy", body: "Another app or tab is using it. Close that, then try again." },
  unsupported: {
    icon: Browser,
    title: "This browser can't open the camera",
    body: "Open this page in Safari or Chrome. Apps like Instagram open links in their own browser, which often blocks the camera.",
  },
  insecure: { icon: LockSimple, title: "The camera needs a secure link", body: "Open this page with https:// at the start of the address." },
  model: {
    icon: WifiSlash,
    title: "Couldn't load the pose model",
    body: "It's a one-time download of about 9 MB. Check your connection and try again.",
  },
  stopped: { icon: CameraSlash, title: "The camera stopped", body: "Another app may have taken it over. Try again." },
  video: { icon: VideoCameraSlash, title: "We couldn't play that video", body: "Try another video from your phone's camera with your whole body in view, from the front or the side." },
  coach: { icon: WifiSlash, title: "Your coach couldn't look at it", body: "Check your connection and try again. Your video stays on your phone." },
  limit: { icon: Clock, title: "That's 5 form checks today", body: "More tomorrow. The squat test with your camera has no limit." },
  locked: { icon: LockSimple, title: "Your free days are up", body: "Form checks come with Pro and Coach." },
};

/** Maps a getUserMedia error to something we can explain. */
export function cameraProblem(e: unknown): ProblemKind {
  const name = (e as { name?: string } | null)?.name ?? "";
  if (["NotAllowedError", "PermissionDeniedError", "SecurityError"].includes(name)) return "denied";
  if (["NotFoundError", "DevicesNotFoundError", "OverconstrainedError"].includes(name)) return "nocamera";
  if (["NotSupportedError", "TypeError"].includes(name)) return "unsupported"; // in-app browsers often say this
  return "busy"; // NotReadableError, AbortError: something else holds the camera
}

// onRetry: left out where trying again can't help (the day's limit, a locked plan).
export function Problem({ kind, onRetry, onBack }: { kind: ProblemKind; onRetry?: () => void; onBack: () => void }) {
  const { icon: I, title, body, steps } = COPY[kind];
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col">
      <Logo />
      <div className="mt-14 grid size-14 place-items-center rounded-2xl bg-mist">
        <I size={28} aria-hidden="true" />
      </div>
      <h1 ref={heading} tabIndex={-1} className="mt-5 text-[30px] leading-tight outline-none">
        {title}
      </h1>
      <p className="mt-2 text-ink-2">{body}</p>
      {steps && (
        <ul className="mt-6 space-y-2 rounded-2xl bg-mist p-4 text-[15px] leading-snug">
          {steps.map(([device, how]) => (
            <li key={device}>
              <strong className="font-semibold">{device}:</strong> {how}
            </li>
          ))}
        </ul>
      )}
      <div className="mt-8 grid gap-3">
        {onRetry && <Button size="lg" onClick={onRetry}>Try again</Button>}
        <Button size="lg" variant="ghost" onClick={onBack}>Back</Button>
      </div>
    </div>
  );
}
