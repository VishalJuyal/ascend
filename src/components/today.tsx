"use client";

import { ArrowsClockwise, Barbell, CameraPlus, CaretDown, CaretLeft, CaretRight, Check, Clock, ForkKnife, IdentificationCard, X } from "@phosphor-icons/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CountUp } from "@/components/count-up";
import { dayTotals, type Food } from "@/lib/food";
import type { MonthPlan } from "@/lib/month";
import { SLOTS, type Slot } from "@/lib/numbers";
import { addDays, toMinutes, type MealTimes } from "@/lib/time";
import { weekday, type Workout } from "@/lib/workouts";

const SLOT_LABEL: Record<Slot, string> = { breakfast: "Breakfast", lunch: "Lunch", snack: "Snack", dinner: "Dinner" };

export type TodayActions = {
  toggleMeal: (planId: string, day: number, slot: Slot, eaten: boolean) => Promise<void>;
  swapMeal: (planId: string, day: number, slot: Slot, to: number) => Promise<void>;
  removeFood: (id: number) => Promise<void>;
};

type Props = {
  plan: MonthPlan;
  today: number; // index of today in the plan
  mealTimes: MealTimes;
  eaten: Record<number, Slot[]>;
  foods?: Food[]; // photo meals counted this month; missing on the sample page
  photos?: Record<number, string>; // food id → a short-lived link to its small photo
  trialLeft?: number | null; // days of free trial left; null when paid
  actions?: TodayActions; // missing on the sample page: everything stays local
  workouts?: (Workout | null)[]; // the week, Monday first; missing on the sample page
  workoutTime?: string;
  name?: string; // for the greeting; missing on the sample page
  now?: number; // minutes past midnight in the member's time zone
  expertApp?: boolean; // they're also an Ascend expert: a way to their expert app
};

const hello = (min: number) => (min < 300 ? "Hi" : min < 720 ? "Good morning" : min < 1020 ? "Good afternoon" : "Good evening");

const fmt = (date: string, o: Intl.DateTimeFormatOptions) => new Date(date).toLocaleDateString("en-US", { ...o, timeZone: "UTC" });
const time12 = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};

// The meal slider shows two meals at a time: meal i first in view (never past the last two), and which meal is first now.
function slide(rail: HTMLElement, i: number, smooth: boolean) {
  const cards = rail.children as HTMLCollectionOf<HTMLElement>;
  const to = cards[Math.max(0, Math.min(i, cards.length - 2))];
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (to) rail.scrollTo({ left: to.offsetLeft - cards[0].offsetLeft, behavior: smooth && !calm ? "smooth" : "instant" });
}
function firstInView(rail: HTMLElement) {
  const cards = rail.children as HTMLCollectionOf<HTMLElement>;
  return cards.length > 1 ? Math.round(rail.scrollLeft / (cards[1].offsetLeft - cards[0].offsetLeft)) : 0;
}

export function Today({ plan, today, mealTimes, eaten: initialEaten, foods: initialFoods = [], photos = {}, trialLeft, actions, workouts, workoutTime, name, now, expertApp }: Props) {
  const [day, setDay] = useState(Math.min(today, 29));
  const [schedule, setSchedule] = useState(plan.schedule);
  const [eaten, setEaten] = useState(initialEaten);
  const [foods, setFoods] = useState(initialFoods);
  const [swapping, setSwapping] = useState<Slot | null>(null);
  const [picking, setPicking] = useState<Slot | null>(null);
  const [undo, setUndo] = useState<{ day: number; slot: Slot; prev: number; ate: boolean } | null>(null);
  const [error, setError] = useState("");
  const [burst, setBurst] = useState(0); // bumps when a day's last meal is ticked
  const [open, setOpen] = useState<Slot | null>(null); // the meal whose recipe shows under the slider
  const [edges, setEdges] = useState({ start: true, end: false }); // which ends of the slider are in view, for its arrows
  // The slider opens on the next meal not ticked yet, the one the line under the greeting names.
  const [startAt] = useState(() =>
    now === undefined ? 0 : Math.max(0, SLOTS.findIndex((s) => !(initialEaten[today] ?? []).includes(s) && toMinutes(mealTimes[s]) >= now - 90)));
  const strip = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLOListElement>(null);

  useEffect(() => {
    strip.current?.querySelector("[data-today]")?.scrollIntoView({ inline: "center", block: "nearest" });
    if (rail.current) slide(rail.current, startAt, false);
  }, [startAt]);

  // An opened recipe below the fold scrolls up into view, with the cards still showing above it.
  useEffect(() => {
    const top = open ? document.getElementById("meal-details")?.getBoundingClientRect().top : undefined;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (top !== undefined && top > innerHeight * 0.7) scrollBy({ top: top - innerHeight * 0.4, behavior: calm ? "instant" : "smooth" });
  }, [open]);

  function pickDay(i: number) {
    setDay(i);
    setOpen(null);
    setPicking(null);
    if (rail.current) slide(rail.current, i === today ? startAt : 0, false);
  }
  function openMeal(slot: Slot) {
    setOpen(open === slot ? null : slot);
    setPicking(null);
  }
  function measure() {
    const r = rail.current;
    if (!r) return;
    const start = r.scrollLeft < 8, end = r.scrollLeft + r.clientWidth > r.scrollWidth - 8;
    setEdges((e) => (e.start === start && e.end === end ? e : { start, end }));
  }

  const date = addDays(plan.starts_on, day);
  const done = eaten[day] ?? [];
  const meals = SLOTS.map((slot) => ({ slot, meal: plan.library[slot][schedule[day][slot]] }));
  const dayFoods = foods.filter((f) => f.day === date);
  const extras = dayFoods.filter((f) => !f.slot);
  const { kcal, protein } = dayTotals({ library: plan.library, schedule }, day, done, dayFoods);
  // The line under the greeting: a welcome on day 1, a cheer on a perfect day, otherwise the next meal.
  const next = meals.find((m) => !done.includes(m.slot) && toMinutes(mealTimes[m.slot]) >= (now ?? 0) - 90);
  const lead = done.length === 4 ? "Perfect day: every meal ticked. That's how it's done."
    : today === 0 && done.length === 0 ? "Welcome to Ascend! Here's day 1 of your plan. Tick each meal as you eat it, and tap Recipe to cook it."
    : next ? `Next up: ${SLOT_LABEL[next.slot].toLowerCase()} at ${time12(mealTimes[next.slot])}, ${next.meal.name.toLowerCase()}.`
    : "Tick the meals you ate today, so your numbers stay right.";

  const shown = open ? meals.find((m) => m.slot === open) : undefined;
  const shownInstead = shown && done.includes(shown.slot) ? dayFoods.find((f) => f.slot === shown.slot) : undefined;

  // A photo meal eaten in a slot's place goes when that meal is unticked or swapped (the server does the same).
  const withoutPhoto = (slot: Slot) => foods.filter((f) => !(f.day === date && f.slot === slot));

  async function toggle(slot: Slot) {
    const on = !done.includes(slot);
    const before = { eaten, foods };
    setEaten({ ...eaten, [day]: on ? [...done, slot] : done.filter((s) => s !== slot) });
    if (!on) setFoods(withoutPhoto(slot));
    if (on && done.length === 3) {
      setBurst((b) => b + 1);
      navigator.vibrate?.([12, 60, 24]);
    } else if (on) navigator.vibrate?.(12);
    try {
      await actions?.toggleMeal(plan.id, day, slot, on);
    } catch {
      setEaten(before.eaten);
      setFoods(before.foods);
      setError("Couldn't save that. Check your connection and try again.");
    }
  }

  async function remove(food: Food) {
    const before = { eaten, foods };
    setFoods(foods.filter((f) => f.id !== food.id));
    if (food.slot) setEaten({ ...eaten, [day]: done.filter((s) => s !== food.slot) });
    setError("");
    try {
      await actions?.removeFood(food.id);
    } catch {
      setEaten(before.eaten);
      setFoods(before.foods);
      setError("Couldn't remove that. Check your connection and try again.");
    }
  }

  // A swapped-in dish starts unticked; Undo brings back the old dish, and its tick.
  async function swap(slot: Slot, to: number, back?: { ate: boolean }) {
    const prev = schedule[day][slot];
    const ate = done.includes(slot);
    setSwapping(slot);
    setPicking(null);
    setError("");
    try {
      await actions?.swapMeal(plan.id, day, slot, to);
      if (back?.ate) await actions?.toggleMeal(plan.id, day, slot, true);
      setSchedule(schedule.map((d, i) => (i === day ? { ...d, [slot]: to } : d)));
      setEaten({ ...eaten, [day]: back?.ate ? [...done, slot] : done.filter((s) => s !== slot) });
      setFoods(withoutPhoto(slot));
      setUndo(back ? null : { day, slot, prev, ate });
    } catch {
      setError("Couldn't swap that dish. Try again.");
    } finally {
      setSwapping(null);
    }
  }

  return (
    <div className="stagger">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-ink-3">{fmt(date, { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="mt-1 text-[30px] leading-tight">
            {day !== today ? (day === today + 1 ? "Tomorrow" : day < today ? "Earlier" : "Coming up")
              : now === undefined ? "Today" : `${hello(now)}${name ? `, ${name.split(" ")[0]}` : ""}`}
          </h1>
          {day === today && now !== undefined && <p className="mt-1 text-[15px] text-ink-2">{lead}</p>}
        </div>
        {(expertApp || trialLeft != null) && (
          <div className="mt-1 flex shrink-0 flex-col items-end gap-2">
            {expertApp && (
              <Link href="/app/expert/calls" className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3 py-1.5 text-xs font-semibold text-paper transition active:scale-95">
                <IdentificationCard size={14} weight="bold" aria-hidden="true" /> Expert app
              </Link>
            )}
            {trialLeft != null && (
              <Link href="/app/upgrade" className="rounded-full bg-mist px-3 py-1.5 text-xs font-medium text-ink-2 hover:bg-line">
                Free trial · {trialLeft} {trialLeft === 1 ? "day" : "days"} left
              </Link>
            )}
          </div>
        )}
      </header>

      <div ref={strip} className="-mx-5 mt-5 flex snap-x gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] pointer-fine:pb-2 pointer-fine:[scrollbar-width:thin]" role="tablist" aria-label="Days this month">
        {schedule.map((_, i) => {
          const d = addDays(plan.starts_on, i);
          const all = (eaten[i]?.length ?? 0) === 4;
          return (
            <button key={i} role="tab" aria-selected={i === day} data-today={i === today || undefined} onClick={() => pickDay(i)}
              className={`flex w-12 shrink-0 snap-center flex-col items-center rounded-2xl py-2 transition active:scale-95 ${
                i === day ? "bg-ink text-paper" : "bg-mist text-ink-2 hover:bg-line"
              }`}>
              <span className="text-[11px] uppercase tracking-wide">{fmt(d, { weekday: "short" }).slice(0, 2)}</span>
              <span className="text-base font-semibold tnum">{fmt(d, { day: "numeric" })}</span>
              <span className={`mt-0.5 size-1.5 rounded-full ${all ? "bg-volt" : i === today ? "bg-current" : "bg-transparent"}`} />
            </button>
          );
        })}
      </div>

      <section className="relative mt-5 rounded-3xl bg-mist p-5" aria-label="Eaten so far">
        <Meter label="Calories" value={kcal} target={plan.targets.kcal} unit="kcal" />
        <Meter label="Protein" value={protein} target={plan.targets.protein} unit="g" className="mt-4" />
        {done.length === 4 && <p className="mt-4 text-sm font-semibold">Perfect day ✓</p>}
        {burst > 0 && <Burst key={burst} />}
      </section>

      {workouts && <WorkoutCard workout={workouts[weekday(date)]} day={weekday(date)} time={workoutTime} />}

      {error && <p role="alert" className="mt-4 text-sm text-alert">{error}</p>}

      <div className="mt-5 flex items-center justify-between gap-3">
        <h2 className="text-lg leading-tight">Meals</h2>
        <div className="flex gap-2">
          {([[-1, "Earlier meals", CaretLeft, edges.start], [1, "Later meals", CaretRight, edges.end]] as const).map(([dir, label, Icon, off]) => (
            <button key={dir} type="button" onClick={() => rail.current && slide(rail.current, firstInView(rail.current) + 2 * dir, true)} disabled={off} aria-label={label}
              className="grid size-11 place-items-center rounded-full border border-line transition hover:border-ink active:scale-95 disabled:pointer-events-none disabled:opacity-30">
              <Icon size={18} weight="bold" aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
      {/* Two meals in view; swipe or use the arrows for the others. Recipe opens the full meal under the slider. */}
      <ol ref={rail} onScroll={measure} aria-label="Meals"
        className="-mx-1 mt-2 flex snap-x snap-mandatory scroll-px-1 gap-3 overflow-x-auto p-1 [scrollbar-width:none]">
        {meals.map(({ slot, meal }, n) => {
          const ate = done.includes(slot);
          const instead = ate ? dayFoods.find((f) => f.slot === slot) : undefined;
          return (
            // Keyed by day too, so picking another day deals its meals in fresh.
            // A tap anywhere on the card opens its recipe, as Recipe does (the tick keeps its own job); keyboards use Recipe.
            <li key={`${day}-${slot}`} style={{ animationDelay: `${n * 60}ms` }} onClick={(e) => !(e.target as HTMLElement).closest("button") && openMeal(slot)}
              className={`flex w-[calc(50%-0.375rem)] shrink-0 cursor-pointer snap-start animate-rise flex-col rounded-3xl border p-3.5 transition ${
                ate ? "border-volt bg-volt/10" : "border-line"} ${open === slot ? "outline-2 outline-ink" : ""}`}>
              <p className="text-xs text-ink-3 tnum">{time12(mealTimes[slot])} · {SLOT_LABEL[slot]}</p>
              <h3 className="mt-1 line-clamp-3 text-base leading-snug [font-stretch:100%] tracking-tight">{meal.name}</h3>
              <p className="mt-1 text-[13px] text-ink-2 tnum">{meal.kcal.toLocaleString("en-US")} kcal · {meal.protein_g} g protein</p>
              {instead && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-medium leading-tight">
                  {photos[instead.id]
                    ? <Image src={photos[instead.id]} alt="" width={24} height={24} unoptimized className="size-6 shrink-0 rounded-md bg-mist object-cover" />
                    : <ForkKnife size={14} aria-hidden="true" className="shrink-0" />}
                  <span className="line-clamp-2">You ate {instead.name}, {instead.kcal.toLocaleString("en-US")} kcal</span>
                </p>
              )}
              <div className="mt-auto flex items-center justify-between gap-2 pt-2">
                <button type="button" onClick={() => openMeal(slot)} aria-expanded={open === slot} aria-controls="meal-details"
                  className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold">
                  Recipe <CaretDown size={14} aria-hidden="true" className={`transition ${open === slot ? "rotate-180" : ""}`} />
                </button>
                <button onClick={() => toggle(slot)} disabled={day > today} aria-pressed={ate}
                  aria-label={ate ? `Ate ${SLOT_LABEL[slot].toLowerCase()}, tap to undo` : `Mark ${SLOT_LABEL[slot].toLowerCase()} as eaten`}
                  className={`grid size-11 shrink-0 place-items-center rounded-full border-2 transition active:scale-90 disabled:opacity-30 ${
                    ate ? "border-volt bg-volt" : "border-line hover:border-ink"
                  }`}>
                  <Check size={20} weight="bold" className={ate ? "animate-pop" : "text-ink-3"} />
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      {shown && (
        <section id="meal-details" key={`${day}-${shown.slot}`} aria-label={`${SLOT_LABEL[shown.slot]} recipe`} className="mt-3 animate-rise rounded-3xl border border-line p-4">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="text-sm text-ink-3 tnum">{time12(mealTimes[shown.slot])} · {SLOT_LABEL[shown.slot]}</p>
              <h3 className="mt-1 text-[19px] leading-snug [font-stretch:100%] tracking-tight">{shown.meal.name}</h3>
              <p className="mt-1.5 flex flex-wrap gap-x-3 text-sm text-ink-2 tnum">
                <span>{shown.meal.kcal.toLocaleString("en-US")} kcal</span>
                <span>{shown.meal.protein_g} g protein</span>
                <span className="inline-flex items-center gap-1"><Clock size={14} />{shown.meal.prep_min} min</span>
              </p>
            </div>
            <button type="button" onClick={() => setOpen(null)} aria-label="Close the recipe"
              className="grid size-11 shrink-0 place-items-center rounded-full text-ink-3 transition hover:bg-mist hover:text-ink">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          {shownInstead && <FoodRow food={shownInstead} photo={photos[shownInstead.id]} label="You ate" onRemove={actions && (() => remove(shownInstead))} className="mt-3 bg-mist" />}
          <div className="mt-4 grid gap-4 text-[15px]">
            <ul className="grid gap-1.5">
              {shown.meal.ingredients.map((x, k) => (
                <li key={k} className="flex gap-3">
                  <span className="w-20 shrink-0 text-ink-3 tnum">{x.qty}</span>
                  <span>{x.item}</span>
                </li>
              ))}
            </ul>
            <ol className="grid gap-2">
              {shown.meal.steps.map((step, k) => (
                <li key={k} className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-mist text-xs font-semibold tnum">{k + 1}</span>
                  <span className="pt-0.5 leading-snug">{step}</span>
                </li>
              ))}
            </ol>
            <p className="text-xs text-ink-3">
              {shown.meal.carbs_g} g carbs · {shown.meal.fat_g} g fat · estimates for the amounts above
            </p>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
            <button onClick={() => setPicking(picking === shown.slot ? null : shown.slot)} disabled={swapping !== null} aria-expanded={picking === shown.slot}
              className="inline-flex min-h-11 items-center gap-1.5 text-sm text-ink-2 hover:text-ink disabled:opacity-50">
              <ArrowsClockwise size={14} className={swapping === shown.slot ? "animate-spin" : ""} />
              {swapping === shown.slot ? "Swapping…" : "Swap this dish"}
            </button>
            {undo?.day === day && undo.slot === shown.slot && swapping === null && (
              <button onClick={() => swap(shown.slot, undo.prev, { ate: undo.ate })} className="text-sm font-semibold underline underline-offset-2">
                Undo swap
              </button>
            )}
          </div>
          {picking === shown.slot && (
            <div className="mt-2 animate-rise rounded-2xl bg-mist p-2">
              <p className="px-2 pt-1 pb-2 text-sm text-ink-2">
                Pick another {SLOT_LABEL[shown.slot].toLowerCase()}. {done.includes(shown.slot) ? "This one is ticked, so the new dish starts unticked." : "Same targets, different dish."}
              </p>
              <ul>
                {plan.library[shown.slot].map((m, k) => k !== schedule[day][shown.slot] && (
                  <li key={k}>
                    <button onClick={() => swap(shown.slot, k)} className="flex w-full items-baseline justify-between gap-3 rounded-xl px-2 py-2.5 text-left hover:bg-paper">
                      <span className="font-medium">{m.name}</span>
                      <span className="shrink-0 text-sm text-ink-2 tnum">{m.kcal} kcal · {m.protein_g} g</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {extras.length > 0 && (
        <section aria-label="Extras" className="mt-5">
          <h2 className="text-sm font-semibold text-ink-3">Extras</h2>
          <ul className="mt-2 space-y-2">
            {extras.map((f) => (
              <li key={f.id}><FoodRow food={f} photo={photos[f.id]} onRemove={actions && (() => remove(f))} className="border border-line" /></li>
            ))}
          </ul>
        </section>
      )}
      {actions && day === today && (
        <Link href="/app/today/meal-scan" className="mt-3 flex items-center gap-3 rounded-3xl border border-line px-4 py-3.5 transition active:bg-mist">
          <CameraPlus size={24} aria-hidden="true" className="shrink-0" />
          <span className="flex-1">
            <span className="block font-semibold">Ate something else?</span>
            <span className="block text-sm text-ink-2">Snap it and Ascend AI counts the calories</span>
          </span>
          <CaretRight aria-hidden="true" weight="bold" className="size-4 shrink-0 text-ink-3" />
        </Link>
      )}
    </div>
  );
}

// A photo meal: in a planned meal's place ("You ate") or an extra.
function FoodRow({ food, photo, label, onRemove, className = "" }: { food: Food; photo?: string; label?: string; onRemove?: () => void; className?: string }) {
  return (
    <div className={`flex items-center gap-3 rounded-2xl p-2 ${className}`}>
      {photo ? (
        <Image src={photo} alt="" width={44} height={44} unoptimized className="size-11 shrink-0 rounded-xl bg-mist object-cover" />
      ) : (
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-mist text-ink-2"><ForkKnife size={20} aria-hidden="true" /></span>
      )}
      <p className="min-w-0 flex-1 text-sm leading-snug">
        {label && <span className="font-semibold">{label}: </span>}{food.name}
        <span className="block text-ink-2 tnum">{food.kcal.toLocaleString("en-US")} kcal · {food.protein_g} g protein · from a photo</span>
      </p>
      {onRemove && (
        <button type="button" onClick={onRemove} aria-label={`Remove ${food.name}`}
          className="grid size-11 shrink-0 place-items-center rounded-full text-ink-3 transition hover:bg-mist hover:text-ink">
          <X size={18} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

function Meter({ label, value, target, unit, className = "" }: { label: string; value: number; target: number; unit: string; className?: string }) {
  const pct = Math.min(100, (value / target) * 100);
  return (
    <div className={className}>
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium">{label}</span>
        <span className="text-ink-2 tnum">
          <strong className="text-ink"><CountUp value={value} /></strong> / {target.toLocaleString("en-US")} {unit}
        </span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-paper" role="progressbar" aria-label={label}
        aria-valuemin={0} aria-valuemax={target} aria-valuenow={value}>
        <div className="h-full animate-fill rounded-full bg-volt transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

// The day's last meal is ticked: dots burst out of the meters.
function Burst() {
  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * 2 * Math.PI;
        const r = i % 2 ? 120 : 85;
        return (
          <span key={i} className={`absolute left-1/2 top-1/2 size-2 animate-burst rounded-full ${i % 3 ? "bg-volt" : "bg-ink"}`}
            style={{ "--x": `${Math.round(Math.cos(a) * r)}px`, "--y": `${Math.round(Math.sin(a) * r * 0.6)}px` } as CSSProperties} />
        );
      })}
    </span>
  );
}

function WorkoutCard({ workout, day, time }: { workout: Workout | null; day: number; time?: string }) {
  if (!workout) {
    return (
      <p className="mt-3 flex items-center gap-3 rounded-3xl border border-line p-4 text-sm text-ink-2">
        <Barbell size={22} className="shrink-0" /> Rest day from training. A walk and a good night&apos;s sleep help your muscles recover.
      </p>
    );
  }
  return (
    <Link href={`/app/train?day=${day}`} className="mt-3 flex items-center gap-3 rounded-3xl bg-ink p-4 text-paper transition active:scale-[0.99]">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-volt text-ink"><Barbell size={22} weight="bold" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-paper/60 tnum">{time ? `${time12(time)} · ` : ""}Workout</span>
        <span className="mt-0.5 block text-[17px] font-semibold leading-snug">{workout.title}: {workout.focus.toLowerCase()}</span>
        <span className="mt-0.5 block text-sm text-paper/60 tnum">{workout.items.length} exercises · about {workout.minutes} min · videos inside</span>
      </span>
      <CaretRight size={18} className="shrink-0" />
    </Link>
  );
}
