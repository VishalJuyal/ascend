import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr";
import type { CSSProperties } from "react";
import motion from "./motion.module.css";
import { container, display, SectionHeading, textLink } from "./section";

// Each figure reads straight into its sentence: "8–10k steps a day is where...".
const FACTS = [
  {
    topic: "Being active",
    figure: "20–30%",
    unit: "",
    text: "higher risk of death for people who aren’t active enough, compared with people who are.",
    source: "World Health Organization, physical activity fact sheet",
    href: "https://www.who.int/news-room/fact-sheets/detail/physical-activity",
  },
  {
    topic: "Walking",
    figure: "8–10k",
    unit: "steps a day",
    text: "is where the drop in risk of death levelled off for adults under 60. For 60 and over, it was 6,000–8,000. The study pooled 15 cohorts, about 47,000 adults.",
    source: "Paluch et al., The Lancet Public Health, 2022",
    href: "https://doi.org/10.1016/S2468-2667(21)00302-9",
  },
  {
    topic: "Strength",
    figure: "30–60",
    unit: "min a week",
    text: "of muscle-strengthening activity was linked to a 10–20% lower risk of death from any cause, and of heart disease and cancer.",
    source: "Momma et al., British Journal of Sports Medicine, 2022",
    href: "https://doi.org/10.1136/bjsports-2021-105061",
  },
];

export function WhyItMatters() {
  return (
    <section aria-labelledby="why-title" className="py-20 sm:py-28">
      <div className={container}>
        <SectionHeading id="why-title" eyebrow="Why it matters" title="Small daily habits change the odds.">
          You don’t need a perfect week. Steady, ordinary activity makes a measurable difference.
        </SectionHeading>
        <ul className="mt-12 grid gap-10 border-t border-line pt-10 sm:mt-16 md:grid-cols-3 md:gap-8">
          {FACTS.map((f) => {
            const lastSpace = f.source.lastIndexOf(" ");
            const [, a, b, unit] = /^(\d+)–(\d+)(.*)$/.exec(f.figure)!;
            return (
              <li key={f.topic} className={`flex flex-col ${motion.reveal}`}>
                <h3 className="text-sm font-semibold tracking-normal text-ink-2 [font-stretch:100%]">{f.topic}</h3>
                <p className="mt-4 flex flex-wrap items-baseline gap-x-2">
                  <span className={`text-4xl tnum lg:text-5xl ${display}`}>
                    <span className="sr-only">{f.figure}</span>
                    {/* Counts up as it scrolls in; the CSS draws the same figure. */}
                    <span aria-hidden="true" data-unit={unit} style={{ "--count-a": a, "--count-b": b } as CSSProperties} className={motion.count} />
                  </span>
                  {f.unit && <span className="text-lg font-semibold">{f.unit}</span>}
                </p>
                <p className="mt-3 text-pretty text-ink-2">{f.text}</p>
                <p className="mt-5 text-sm font-medium">
                  <a
                    href={f.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`underline decoration-line underline-offset-4 hover:decoration-ink ${textLink}`}
                  >
                    {f.source.slice(0, lastSpace + 1)}
                    {/* The last word and the arrow wrap together, so the arrow never sits alone on a line. */}
                    <span className="whitespace-nowrap">
                      {f.source.slice(lastSpace + 1)}
                      <ArrowUpRightIcon aria-hidden="true" weight="bold" className="ml-1 inline size-3.5 align-[-0.125em]" />
                    </span>
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </p>
              </li>
            );
          })}
        </ul>
        <p className="mt-12 text-sm text-ink-2">Ascend gives general wellness guidance, not medical advice.</p>
      </div>
    </section>
  );
}
