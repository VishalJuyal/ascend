"use client";

import { ArrowRight } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { FormResult, type FormDone } from "@/components/squat/form-result";
import { keptOnPhone } from "@/components/squat/kept";
import { ButtonLink } from "@/components/ui";
import { usePickSquatVideo } from "../../_components/squat-host";

// On the phone that filmed it, the whole check plays back (kept there, never uploaded). Elsewhere, its words and what
// was measured. Checks from before results were saved kept only their score.
export function PastCheck({ id, name, score, saved, when }: { id: number; name: string; score: number | null; saved: object | null; when: string }) {
  const pick = usePickSquatVideo();
  const [local, setLocal] = useState<FormDone | null>();
  useEffect(() => {
    keptOnPhone(id).then(setLocal, () => setLocal(null));
  }, [id]);
  if (local === undefined) return null; // a moment, while this phone is asked
  // The saved reps keep only their number and times, enough for the words; the replay needs this phone's copy.
  const result = local ?? (saved && ({ ...saved, clip: null, track: [], stills: [] } as unknown as FormDone));
  if (result) return <FormResult result={result} when={when} onAgain={(file) => pick(file, result.exercise.key, result.exercise.video)} />;
  return (
    <div className="stagger">
      <p className="text-sm text-ink-3">Form check · {when}</p>
      <h1 className="mt-1 text-[30px] leading-tight">{name}</h1>
      <section aria-label="Summary" className="mt-4 rounded-3xl bg-ink p-6 text-paper">
        <p className="text-sm text-paper/60">Form score</p>
        <p className="mt-1 flex items-baseline gap-1.5">
          <span className="text-7xl font-extrabold leading-none tracking-tight text-volt tnum [font-stretch:112.5%]">{score ?? "–"}</span>
          <span className="text-paper/60">/ 100</span>
        </p>
      </section>
      <p className="mt-4 text-[15px] text-ink-2">
        This check is from before results were saved, so only its score is here. Every check from now on opens in full.
      </p>
      <ButtonLink href="/app/train" size="lg" className="mt-6 w-full">
        Back to training <ArrowRight size={18} weight="bold" aria-hidden="true" />
      </ButtonLink>
    </div>
  );
}
