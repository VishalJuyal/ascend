import type { ReactNode } from "react";

// The 404 and error screens: Ascend's three rising steps, with the top step missing (404) or falling over (error).
export function Oops({ code, title, children }: { code: 404 | 500; title: string; children: ReactNode }) {
  return (
    <div className="flex animate-rise flex-col items-center text-center">
      <svg viewBox="0 0 240 150" className="w-56 sm:w-64" aria-hidden="true">
        <line x1="12" y1="132" x2="228" y2="132" strokeWidth="3" strokeLinecap="round" className="stroke-line" />
        <rect x="36" y="92" width="40" height="40" rx="8" className="fill-ink" />
        <rect x="90" y="62" width="40" height="70" rx="8" className="fill-ink" />
        {code === 404 ? (
          <g className="motion-safe:animate-pulse">
            <rect x="144" y="32" width="40" height="100" rx="8" strokeWidth="3" strokeDasharray="8 7" className="fill-mist stroke-ink-3" />
            <text x="164" y="92" textAnchor="middle" fontSize="34" fontWeight="800" className="fill-ink-2">?</text>
          </g>
        ) : (
          <>
            <rect x="144" y="32" width="40" height="100" rx="8" transform="rotate(28 184 132)" className="fill-volt stroke-ink" strokeWidth="3" />
            <path d="M150 30 l-8 -8 M164 22 l-2 -11 M178 26 l6 -9" strokeWidth="3" strokeLinecap="round" className="stroke-ink-3" />
          </>
        )}
      </svg>
      <p className="mt-6 flex items-center gap-2 text-sm font-semibold text-ink-2">
        <span className="size-2 rounded-full bg-volt" />
        {code === 404 ? "Error 404 · Page not found" : "Something went wrong"}
      </p>
      <h1 className="mt-3 text-[34px] leading-[1.05] text-balance sm:text-5xl">{title}</h1>
      {children}
    </div>
  );
}
