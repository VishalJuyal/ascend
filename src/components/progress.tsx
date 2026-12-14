import type { Icon } from "@phosphor-icons/react";
import { ArrowRightIcon, BarbellIcon, ForkKnifeIcon, ScalesIcon, TargetIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { CalendarDay, Progress } from "@/lib/progress";

// The Progress board: on Me with the member's own numbers, and on the home page with an example member's.
const MOOD = {
  new: ["Your first week starts now", "Tick meals as you eat them and mark workouts done. This page fills in as you go."],
  slow: ["Slow start? That's normal", "Every day is a fresh chance. Start with the first step below."],
  building: ["You're building the habit", "A few more days on track and it starts to feel easy."],
  great: ["You're on a roll", "Keep the streak going. Small days add up."],
} as const;
const display = "font-extrabold [font-stretch:112.5%] tracking-tight tnum";
const short = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const signed = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n)}`;

// links: off for the example on the home page, where the app's pages aren't one tap away.
type Props = { p: Progress; links?: boolean; weightForm?: ReactNode };
export function ProgressBoard({ p, links = true, weightForm }: Props) {
  const [title, sub] = MOOD[p.mood];
  const w = p.weight;
  return (
    <div className="space-y-3">
      <section className="rounded-3xl bg-ink p-5 text-paper">
        <h2 className="text-xl">{title}</h2>
        <p className="mt-1 text-sm text-pretty text-paper/70">{sub}</p>
        <div className="mt-5 flex items-end justify-between gap-4">
          <p>
            <span className={`block text-5xl leading-none ${display}`}>{p.streak}</span>
            <span className="mt-2 block text-sm text-paper/70">{p.streak === 1 ? "day" : "days"} on track in a row</span>
          </p>
          <Calendar days={p.calendar} />
        </div>
        <p className="mt-3 text-right text-[11px] text-paper/50">Brighter: more meals ticked · dot: workout done</p>
      </section>

      <div className="grid grid-cols-2 gap-3">
        <Stat icon={ForkKnifeIcon} label="Meals, last 7 days" value={`${p.meals.ticked}/${p.meals.due}`} share={p.meals.due ? p.meals.ticked / p.meals.due : 0} />
        <Stat icon={BarbellIcon} label="Workouts this week" value={`${p.workouts.done}/${p.workouts.planned}`} share={p.workouts.done / p.workouts.planned} />
        <Stat icon={TargetIcon} label="Form score" value={p.form ? String(p.form.score) : "–"}
          note={p.form ? `${p.form.name}${p.form.change ? ` · ${signed(p.form.change)}` : ""}` : "No checks yet"} />
        <Stat icon={ScalesIcon} label="Weight" value={w ? `${w.latest} kg` : "–"}
          note={!w ? "Not logged yet" : w.points.length < 2 ? "First weigh-in" : `${signed(w.change)} kg in ${w.weeks || 1} ${w.weeks > 1 ? "weeks" : "week"}`} />
      </div>

      <section className="rounded-3xl border border-line p-5">
        <h2 className="text-lg">What to do next</h2>
        <ol className="mt-3 space-y-4">
          {p.tips.map((t, i) => (
            <li key={t.text} className="flex gap-3">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-volt text-xs font-bold tnum">{i + 1}</span>
              <div className="min-w-0 text-[15px] text-pretty">
                <p>{t.text}</p>
                {links && t.href && t.action && (
                  t.href.startsWith("#")
                    ? <a href={t.href} className="mt-1 inline-flex items-center gap-1 text-sm font-semibold underline">{t.action}</a>
                    : <Link href={t.href} prefetch={t.href.startsWith("/app/") ? undefined : false} className="mt-1 inline-flex items-center gap-1 text-sm font-semibold underline">
                        {t.action}<ArrowRightIcon aria-hidden="true" weight="bold" className="size-3.5" />
                      </Link>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id={links ? "weight" : undefined} className="scroll-mt-20 rounded-3xl bg-mist p-5">
        <h2 className="text-lg">Weight</h2>
        {w && w.points.length > 1 ? (
          <WeightChart points={w.points} />
        ) : (
          <p className="mt-1 text-sm text-ink-2">
            {w ? "One weigh-in so far. Log the next one in a week to see your trend." : "Once a week, at the same time of day, is enough to see your trend."}
          </p>
        )}
        {weightForm}
      </section>
    </div>
  );
}

function Stat({ icon: Icon, label, value, share, note }: { icon: Icon; label: string; value: string; share?: number; note?: string }) {
  return (
    <div className="rounded-3xl bg-mist p-4">
      <p className="flex items-center gap-1.5 text-xs font-medium text-ink-2">
        <Icon aria-hidden="true" className="size-4" />
        {label}
      </p>
      <p className={`mt-2 text-2xl ${display}`}>{value}</p>
      {share != null && (
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper">
          <div className="h-full rounded-full bg-volt" style={{ width: `${Math.round(Math.min(1, share) * 100)}%` }} />
        </div>
      )}
      {note && <p className="mt-1 truncate text-xs text-ink-2">{note}</p>}
    </div>
  );
}

const LEVEL = ["bg-paper/10", "bg-volt/30", "bg-volt/55", "bg-volt/80", "bg-volt"];
function Calendar({ days }: { days: CalendarDay[] }) {
  const counted = days.filter((d) => d.state === "past" || d.state === "today");
  const label = `Last 4 weeks: ${counted.filter((d) => d.meals >= 3).length} days with 3 or more meals ticked, ${counted.filter((d) => d.workout).length} workouts done.`;
  return (
    <div role="img" aria-label={label} className="shrink-0">
      <div aria-hidden="true" className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-paper/45">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i}>{d}</span>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {days.map((d, k) => (
          <span key={d.date} data-cell="" style={{ "--i": k } as CSSProperties}
            className={`grid size-3.5 place-items-center rounded-[4px] ${
              d.state === "future" ? "ring-1 ring-paper/10 ring-inset" : d.state === "before" ? "bg-paper/5" : LEVEL[d.meals]
            } ${d.state === "today" ? "outline outline-1 outline-offset-1 outline-paper" : ""}`}>
            {d.workout && <span className={`size-1.5 rounded-full ${d.meals >= 2 ? "bg-ink" : "bg-volt"}`} />}
          </span>
        ))}
      </div>
    </div>
  );
}

function WeightChart({ points }: { points: { day: string; kg: number }[] }) {
  const kgs = points.map((p) => p.kg);
  const pad = Math.max(0.5, (Math.max(...kgs) - Math.min(...kgs)) * 0.2);
  const top = Math.max(...kgs) + pad, range = top - (Math.min(...kgs) - pad);
  const t0 = Date.parse(points[0].day), span = Math.max(1, Date.parse(points.at(-1)!.day) - t0);
  const xy = points.map((p) => [8 + ((Date.parse(p.day) - t0) / span) * 284, 8 + ((top - p.kg) / range) * 72] as const);
  const line = "M" + xy.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L");
  const [ex, ey] = xy.at(-1)!;
  const first = points[0], last = points.at(-1)!;
  return (
    <figure className="mt-3">
      <svg viewBox="0 0 300 88" className="h-auto w-full overflow-visible" role="img"
        aria-label={`Weight from ${first.kg} kg on ${short(first.day)} to ${last.kg} kg on ${short(last.day)}, ${points.length} weigh-ins.`}>
        <path d={`${line} L${ex.toFixed(1)},88 L${xy[0][0].toFixed(1)},88 Z`} className="fill-volt/35" />
        <path d={line} data-line="" pathLength={1} fill="none" className="stroke-ink" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx={ex} cy={ey} r="5" className="fill-volt stroke-ink" strokeWidth="2" />
      </svg>
      <figcaption className="mt-1 flex justify-between text-xs text-ink-2 tnum">
        <span>{short(first.day)} · {first.kg} kg</span>
        <span>{short(last.day)} · {last.kg} kg</span>
      </figcaption>
    </figure>
  );
}
