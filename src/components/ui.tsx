import Link from "next/link";
import type { ComponentProps } from "react";

// The mark: three rising steps. Ascend = one step up every day.
// busy: the steps light up one after another while something builds (the calm 3s pulse).
export function Mark({ size = 28, busy = false }: { size?: number; busy?: boolean }) {
  const step = (i: number) => (busy ? { className: "motion-safe:animate-pulse", style: { animationDelay: `${i * 0.5}s` } } : {});
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#C6F432" />
      <rect x="7" y="18" width="5" height="7" rx="1.5" fill="#14161A" {...step(0)} />
      <rect x="13.5" y="13" width="5" height="12" rx="1.5" fill="#14161A" {...step(1)} />
      <rect x="20" y="7" width="5" height="18" rx="1.5" fill="#14161A" {...step(2)} />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 font-extrabold text-lg [font-stretch:112.5%] tracking-tight">
      <Mark />
      <span>Ascend<span className="text-ink-2">.ai</span></span>
    </Link>
  );
}

const base =
  "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";
const variants = {
  volt: "bg-volt text-ink hover:bg-volt-deep",
  ink: "bg-ink text-paper hover:bg-ink/85",
  ghost: "bg-mist text-ink hover:bg-line",
  paper: "bg-paper text-ink hover:bg-line", // on a mist card, where ghost wouldn't show
};
const sizes = { md: "h-11 px-5 text-[15px]", lg: "h-14 px-7 text-base" };

type Look = { variant?: keyof typeof variants; size?: keyof typeof sizes };
export const btn = ({ variant = "volt", size = "md" }: Look = {}) => `${base} ${variants[variant]} ${sizes[size]}`;

export function Button({ variant, size, className = "", ...p }: ComponentProps<"button"> & Look) {
  return <button {...p} className={`${btn({ variant, size })} ${className}`} />;
}

export function ButtonLink({ variant, size, className = "", ...p }: ComponentProps<typeof Link> & Look) {
  return <Link {...p} className={`${btn({ variant, size })} ${className}`} />;
}
