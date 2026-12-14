"use client";

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import Loading from "../loading";

const SquatCheck = dynamic(() => import("@/components/squat/squat-check").then((m) => m.SquatCheck), { loading: Loading });

type Picked = { file: File; exercise: string; video?: string }; // video: YouTube id of the exercise done right
const Pick = createContext<(file: File, exercise: string, video?: string) => void>(() => {});
/** Checks a video of a set picked on another page (the Train tab's card): the check opens with it. */
export const usePickSquatVideo = () => useContext(Pick);

// The squat check lives in the app shell, not in its page, so an uploaded video keeps being checked while people
// use the other tabs, with a bar on top of each page. Its page (train/workout-check) only checks access.
export function SquatHost({ children }: { children: ReactNode }) {
  const here = usePathname() === "/app/train/workout-check";
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  // A video picked on another page waits here till the check opens with it. Each pick is a new check (the key).
  const [picked, setPicked] = useState<{ video: Picked | null; n: number }>({ video: null, n: 0 });
  const pick = useCallback((file: File, exercise: string, video?: string) => {
    setPicked((p) => ({ video: { file, exercise, video }, n: p.n + 1 }));
    router.push("/app/train/workout-check");
  }, [router]);
  const onBusy = useCallback((b: boolean) => {
    setBusy(b);
    if (b) setPicked((p) => (p.video ? { ...p, video: null } : p)); // the check has it now
  }, []);
  return (
    <Pick value={pick}>
      {(here || busy) && <SquatCheck key={picked.n} inApp away={!here} picked={picked.video} onBusy={onBusy} />}
      {!here && children}
    </Pick>
  );
}
