import { CheckIcon } from "@phosphor-icons/react/dist/ssr";
import { Mark } from "@/components/ui";
import motion from "./motion.module.css";

// Small pieces of app UI used as illustrations. Callers wrap them in role="img" with a label.

export const miniCard = "rounded-2xl bg-paper p-4 shadow-[0_1px_2px_rgba(20,22,26,0.05)] ring-1 ring-line";

export function Notification({ title, body, time = "now", className = "" }: { title: string; body: string; time?: string; className?: string }) {
  return (
    <div
      className={`flex items-start gap-3 rounded-[20px] bg-paper/95 p-3.5 text-left text-ink shadow-[0_24px_48px_-20px_rgba(20,22,26,0.4)] ring-1 ring-ink/5 backdrop-blur-xl ${className}`}
    >
      <Mark size={34} />
      <div className="min-w-0 flex-1 leading-snug">
        <div className="flex items-center justify-between gap-2 text-[11px] text-ink-2">
          <span className="font-semibold tracking-wide uppercase">Ascend</span>
          <span>{time}</span>
        </div>
        <div className="mt-0.5 text-[14px] font-semibold">{title}</div>
        <div className="text-[13px] text-ink-2">{body}</div>
      </div>
    </div>
  );
}

// A meal tick: volt when done, an empty ring when not. `animate` plays the tick once on load.
export function Tick({ done, animate = false, className = "size-7" }: { done: boolean; animate?: boolean; className?: string }) {
  if (!done) return <span className={`shrink-0 rounded-full border-[1.5px] border-line ${className}`} />;
  return (
    <span className={`grid shrink-0 place-items-center rounded-full bg-volt text-ink ${animate ? motion.tick : ""} ${className}`}>
      <CheckIcon weight="bold" className="size-[55%]" />
    </span>
  );
}
