// Something important is done: a volt circle pops in and the tick draws itself.
export function DoneMark({ size = 56, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 56 56" aria-hidden="true" className={className}>
      <circle cx="28" cy="28" r="28" fill="#C6F432" className="origin-center animate-pop [transform-box:fill-box]" />
      <path d="M17 29l7 7 15-16" fill="none" stroke="#14161A" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round"
        pathLength={1} strokeDasharray={1} className="animate-draw" />
    </svg>
  );
}
