"use client";

import { useEffect, useRef, useState } from "react";

// Numbers roll to their new value so a change is felt, not just seen. With `from`, they also roll in on first show.
export function CountUp({ value, decimals = 0, from }: { value: number; decimals?: number; from?: number }) {
  const [shown, setShown] = useState(from ?? value);
  const prev = useRef(from ?? value);
  useEffect(() => {
    const start = performance.now();
    const a = prev.current;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    const tick = (t: number) => {
      const k = still ? 1 : Math.min(1, (t - start) / 500);
      setShown(a + (value - a) * (1 - (1 - k) ** 3));
      if (k < 1) raf = requestAnimationFrame(tick);
      else prev.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{shown.toLocaleString("en-US", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</>;
}
