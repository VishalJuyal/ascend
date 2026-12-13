import { Fragment, type ReactNode } from "react";
import motion from "./motion.module.css";

export const container = "mx-auto w-full max-w-6xl px-5 sm:px-8";
// Same display face as h1-h3, for numbers and titles that are not headings.
export const display = "font-extrabold [font-stretch:112.5%] tracking-tight";
export const textLink =
  "rounded-sm transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink";

type HeadingProps = { id: string; eyebrow: string; title: string; children?: ReactNode; dark?: boolean };

export function SectionHeading({ id, eyebrow, title, children, dark = false }: HeadingProps) {
  const muted = dark ? "text-paper/70" : "text-ink-2";
  return (
    <div className={`max-w-4xl ${motion.reveal}`}>
      <p className={`flex items-center gap-2.5 text-sm font-semibold ${muted}`}>
        <span aria-hidden="true" className="size-2 rounded-full bg-volt" />
        {eyebrow}
      </p>
      <h2 id={id} className="mt-4 text-[2.125rem] leading-[1.05] sm:text-5xl">
        {/* Each sentence wraps as a unit, so a line never ends on the first word of the next sentence. */}
        {title.split(/(?<=\.)\s+/).map((sentence, i) => (
          <Fragment key={sentence}>
            {i > 0 && " "}
            <span className="inline-block">{sentence}</span>
          </Fragment>
        ))}
      </h2>
      {children && <p className={`mt-5 max-w-2xl text-lg text-pretty ${muted}`}>{children}</p>}
    </div>
  );
}
