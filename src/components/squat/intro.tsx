"use client";

import { Camera, DeviceMobile, LockSimple, PersonSimple, UploadSimple, type Icon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { Button, Logo } from "@/components/ui";
import { MAX_VIDEO_BYTES } from "./upload";

// job: an upload being checked in the background, shown in place of the buttons. saves: in the app, an uploaded video
// gets the full form check and is kept in Train's history.
export function Intro({ onStart, onUpload, job, saves }: { onStart: () => void; onUpload: (file: File) => void; job?: ReactNode; saves?: boolean }) {
  return (
    // Sized by its container, not the window, so it stays one column inside the app.
    <div className="@container flex flex-1 flex-col">
      <div className="mx-auto w-full max-w-md flex-1 @5xl:grid @5xl:max-w-5xl @5xl:grid-cols-[1fr_1.1fr] @5xl:content-center @5xl:gap-x-16">
        <header className="@5xl:col-span-2 @5xl:mb-12">
          <Logo />
        </header>
        <div>
          <h1 className="mt-10 text-[36px] leading-[1.05] @5xl:mt-0 @5xl:text-5xl">30-second squat check</h1>
          <p className="mt-3 text-lg text-ink-2">Squat for 30 seconds. Get your reps, a form score and what to fix.</p>
        </div>
        <div className="mt-8 rounded-3xl bg-mist px-3 pb-2 pt-4 @5xl:row-span-2 @5xl:mt-0 @5xl:self-center @5xl:p-8">
          <SetupArt />
        </div>
        <div>
          <ul className="mt-7 space-y-3.5 text-[15px] leading-snug">
            <Item icon={DeviceMobile}>Lean your phone against something on the floor.</Item>
            <Item icon={PersonSimple}>Step 2 to 3 m back and face it straight on, head to feet in view.</Item>
            <Item icon={LockSimple}>{saves ? "The live test runs on your phone. An uploaded video gets the full check, with a replay, and is saved privately to your History." : "Runs on your phone. Video never leaves it."}</Item>
          </ul>
          {job || (
            <>
              <Button size="lg" className="mt-8 w-full" onClick={onStart}>
                <Camera size={20} weight="bold" aria-hidden="true" /> Start camera
              </Button>
              <UploadButton size="lg" variant="ghost" className="mt-3 w-full" onUpload={onUpload}>
                <UploadSimple size={20} weight="bold" aria-hidden="true" /> Upload a video
              </UploadButton>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Picks a video from the phone, and turns away ones over 100 MB. Also on the Train tab's form check card. */
export function UploadButton({ onUpload, ...button }: { onUpload: (file: File) => void } & ComponentProps<typeof Button>) {
  const picker = useRef<HTMLInputElement>(null);
  const [tooBig, setTooBig] = useState(false);
  return (
    <>
      <Button {...button} onClick={() => picker.current?.click()} />
      <input ref={picker} type="file" accept="video/*" hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = ""; // so picking the same file again still fires
          if (!file) return;
          setTooBig(file.size > MAX_VIDEO_BYTES);
          if (file.size <= MAX_VIDEO_BYTES) onUpload(file);
        }} />
      {tooBig && <p role="alert" className="mt-3 text-center text-sm text-alert">That video is over 100 MB. Trim it to just your set and try again.</p>}
    </>
  );
}

function Item({ icon: I, children }: { icon: Icon; children: ReactNode }) {
  return (
    <li className="flex items-center gap-3">
      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-mist">
        <I size={18} aria-hidden="true" />
      </span>
      {children}
    </li>
  );
}

// Side view: phone leaning on books, you 2 to 3 m away inside its view, squatting on a loop.
// Each joint group rotates about its own joint; angles are relative to the parent group.
const JOINT = { ankle: "270px 168px", knee: "270px 140px", hip: "270px 110px", shoulder: "270px 68px" };

function SetupArt() {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const groups = ref.current?.querySelectorAll<SVGGElement>("[data-deg]") ?? [];
    const runs = Array.from(groups, (g) => {
      const bent = `rotate(${g.dataset.deg}deg)`;
      return g.animate(
        [
          { transform: "rotate(0deg)", offset: 0, easing: "ease-in-out" },
          { transform: "rotate(0deg)", offset: 0.12, easing: "ease-in-out" },
          { transform: bent, offset: 0.5, easing: "ease-in-out" },
          { transform: bent, offset: 0.62, easing: "ease-in-out" },
          { transform: "rotate(0deg)", offset: 1 },
        ],
        { duration: 2800, iterations: Infinity },
      );
    });
    return () => runs.forEach((r) => r.cancel());
  }, []);

  const limb = { stroke: "#14161a", strokeWidth: 6, strokeLinecap: "round", fill: "none" } as const;
  return (
    <svg ref={ref} viewBox="0 0 340 204" className="h-auto w-full" role="img" aria-labelledby="squat-setup-title">
      <title id="squat-setup-title">
        Your phone leans against books on the floor. You stand 2 to 3 metres away, facing it, with your whole body inside its view.
      </title>
      <polygon points="62,138 300,20 300,170" fill="#c6f432" opacity="0.45" />
      <line x1="14" y1="170" x2="326" y2="170" stroke="#e6e8e3" strokeWidth="2" strokeLinecap="round" />
      <rect x="10" y="158" width="42" height="12" rx="2" fill="#8b9097" />
      <rect x="15" y="147" width="34" height="11" rx="2" fill="#5b6068" />
      <g transform="rotate(-14 68 170)">
        <rect x="59" y="132" width="19" height="38" rx="4.5" fill="#14161a" />
        <rect x="61.5" y="135.5" width="14" height="31" rx="2.5" fill="#c6f432" />
      </g>
      <g>
        <line x1="274" y1="168" x2="257" y2="168" {...limb} />
        <g data-deg="-25" style={{ transformOrigin: JOINT.ankle }}>
          <line x1="270" y1="168" x2="270" y2="140" {...limb} />
          <g data-deg="115" style={{ transformOrigin: JOINT.knee }}>
            <line x1="270" y1="140" x2="270" y2="110" {...limb} />
            <g data-deg="-130" style={{ transformOrigin: JOINT.hip }}>
              <line x1="270" y1="110" x2="270" y2="68" {...limb} />
              <circle cx="270" cy="51" r="10" fill="#14161a" />
              <g data-deg="40" style={{ transformOrigin: JOINT.shoulder }}>
                <line x1="270" y1="70" x2="243" y2="70" {...limb} strokeWidth={5} />
              </g>
            </g>
          </g>
        </g>
      </g>
      <g stroke="#8b9097" strokeWidth="1.5" strokeLinecap="round">
        <line x1="68" y1="184" x2="270" y2="184" />
        <line x1="68" y1="179" x2="68" y2="189" />
        <line x1="270" y1="179" x2="270" y2="189" />
      </g>
      <rect x="143" y="176" width="54" height="16" fill="#f6f7f5" />
      <text x="170" y="188.5" textAnchor="middle" className="fill-ink-2 text-[12px] font-semibold">
        2–3 m
      </text>
    </svg>
  );
}
