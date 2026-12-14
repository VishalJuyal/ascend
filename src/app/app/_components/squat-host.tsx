"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import Loading from "../loading";

const SquatCheck = dynamic(() => import("@/components/squat/squat-check").then((m) => m.SquatCheck), { loading: Loading });

// The squat check lives in the app shell, not in its page, so an uploaded video keeps being checked while people
// use the other tabs, with a bar on top of each page. Its page (train/squat) only checks access.
export function SquatHost({ children }: { children: ReactNode }) {
  const here = usePathname() === "/app/train/squat";
  const [busy, setBusy] = useState(false);
  return (
    <>
      {(here || busy) && <SquatCheck inApp away={!here} onBusy={setBusy} />}
      {!here && children}
    </>
  );
}
