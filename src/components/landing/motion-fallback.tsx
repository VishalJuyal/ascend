"use client";

import { useEffect } from "react";
import motion from "./motion.module.css";

// Safari before 26 and Firefox can't tie an animation to scrolling, so there each part plays its move once as it comes
// into view. With reduced motion asked for, nothing moves either way.
export function MotionFallback() {
  useEffect(() => {
    if (CSS.supports("animation-timeline: view()") || !matchMedia("(prefers-reduced-motion: no-preference)").matches) return;
    const root = document.documentElement;
    root.setAttribute("data-io", "");
    const seen = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.setAttribute("data-in", "");
          seen.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    const parts = [motion.reveal, motion.count, motion.week, motion.chat, motion.seq].map((c) => `.${c}`);
    document.querySelectorAll([...parts, `.${motion.seq} figure`].join(",")).forEach((el) => seen.observe(el));
    return () => {
      seen.disconnect();
      root.removeAttribute("data-io");
    };
  }, []);
  return null;
}
