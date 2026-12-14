"use client";

import { Camera, LockSimple, UploadSimple } from "@phosphor-icons/react";
import { UploadButton } from "@/components/squat/intro";
import { ButtonLink } from "@/components/ui";
import { usePickSquatVideo } from "../../_components/squat-host";

// The squat check, two ways: a video of a set they filmed, or the camera right now.
export function FormCheck() {
  const pick = usePickSquatVideo();
  return (
    <section aria-labelledby="form-check" className="mt-8 rounded-3xl bg-mist p-5">
      <h2 id="form-check" className="text-lg">Are you doing it right?</h2>
      <p className="mt-1 text-sm text-ink-2">Do your squats, film them and upload the video. We&apos;ll count your reps and tell you what to fix.</p>
      <UploadButton variant="ink" className="mt-4 w-full" onUpload={pick}>
        <UploadSimple size={18} weight="bold" aria-hidden="true" /> Upload a video
      </UploadButton>
      <p className="mt-6 text-sm text-ink-2">
        <span className="font-semibold text-ink">Or test your squats right now.</span> It&apos;s easy: we track you live and tell you if you&apos;re doing it right.
      </p>
      <ButtonLink href="/app/train/squat" variant="paper" className="mt-4 w-full">
        <Camera size={18} weight="bold" aria-hidden="true" /> Test now
      </ButtonLink>
      <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-ink-3">
        <LockSimple size={14} aria-hidden="true" /> Runs on your phone. Your video never leaves it.
      </p>
    </section>
  );
}
