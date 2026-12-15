import {
  ArrowRightIcon,
  BarbellIcon,
  BatteryFullIcon,
  CameraPlusIcon,
  CaretLeftIcon,
  CaretRightIcon,
  CellSignalFullIcon,
  ChatsCircleIcon,
  ForkKnifeIcon,
  SparkleIcon,
  TargetIcon,
  UserCircleIcon,
  WifiHighIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { CSSProperties } from "react";
import { ButtonLink } from "@/components/ui";
import { Notification, Tick } from "./mockups";
import motion from "./motion.module.css";
import { container, display } from "./section";

// The headline's rolling word and the chip that lights with it.
const ROLL = [
  ["eat", "Meals", ForkKnifeIcon],
  ["lift", "Workouts", BarbellIcon],
  ["fix", "Form check", TargetIcon],
] as const;

type Meal = { time: string; slot: string; dish: string; kcal: number; protein: number; done?: boolean; next?: boolean };

// One realistic day for a 36-year-old woman, 165 cm, 65 kg, losing fat: 1,850 kcal and 130 g protein.
const TARGET = { kcal: 1850, protein: 130 };
const MEALS: Meal[] = [
  { time: "8:00 am", slot: "Breakfast", dish: "Veggie omelette + toast", kcal: 450, protein: 31, done: true },
  { time: "1:00 pm", slot: "Lunch", dish: "Grilled chicken salad", kcal: 610, protein: 46, next: true },
  { time: "4:30 pm", slot: "Snack", dish: "Greek yogurt + berries", kcal: 200, protein: 18 },
  { time: "8:00 pm", slot: "Dinner", dish: "Salmon, rice + greens", kcal: 590, protein: 35 },
];
const WORKOUT = { time: "6:00 pm", title: "Push: chest, shoulders and triceps", exercises: 6, minutes: 55 };
const DAYS: [string, number][] = [["Su", 7], ["Mo", 8], ["Tu", 9], ["We", 10], ["Th", 11], ["Fr", 12], ["Sa", 13]];

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="overflow-clip">
      <div
        className={`${container} grid items-center gap-16 pt-12 pb-20 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-10 lg:pt-20 lg:pb-24`}
      >
        <div className="max-w-xl">
          <ul aria-label="What you get" className="flex flex-wrap gap-2">
            {ROLL.map(([, label, Icon], i) => (
              <li key={label} style={{ "--i": i } as CSSProperties}
                className={`inline-flex items-center gap-1.5 rounded-full bg-mist px-3.5 py-1.5 text-[13px] font-semibold text-ink-2 ${motion.chip}`}>
                <Icon aria-hidden="true" weight="bold" className="size-3.5" />
                {label}
              </li>
            ))}
          </ul>
          <h1 id="hero-title" className="mt-6 text-[2.75rem] leading-[1.02] sm:text-6xl lg:text-7xl">
            <span className="sr-only">Know exactly what to eat, lift and fix today.</span>
            {/* The word rolls with its chip above; with reduced motion it stays "eat". */}
            <span aria-hidden="true">
              Know exactly what to{" "}
              <span className={`rounded-[0.18em] bg-volt px-[0.12em] ${motion.roll}`}>
                {ROLL.map(([word], i) => (
                  <span key={word} style={{ "--i": i } as CSSProperties} className={`${motion.turn} ${i ? "invisible motion-safe:visible" : ""}`}>
                    {word}
                  </span>
                ))}
              </span>{" "}
              today.
            </span>
          </h1>
          <p className="mt-6 max-w-lg text-lg text-pretty text-ink-2 sm:text-xl">
            Tell us your goal and your body. In under a minute you get meals that fit your calories and protein, workouts
            for the gym or home, and a form check that watches every rep. Your phone nudges you before each one.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
            <ButtonLink href="/start" size="lg">
              Build my plan
              <ArrowRightIcon aria-hidden="true" weight="bold" className="size-4.5" />
            </ButtonLink>
            <ButtonLink href="/sample" size="lg" variant="ghost">See a sample day</ButtonLink>
            <p className="w-full text-sm font-medium text-ink-2">3 days free · no card</p>
          </div>
        </div>
        <HeroVisual />
      </div>
    </section>
  );
}

function HeroVisual() {
  const eaten = MEALS.filter((m) => m.done);
  const kcal = eaten.reduce((sum, m) => sum + m.kcal, 0);
  const protein = eaten.reduce((sum, m) => sum + m.protein, 0);
  const label =
    `The Ascend app on a phone, on Monday. Today: ${kcal} of ${TARGET.kcal} kcal and ${protein} of ${TARGET.protein} g protein eaten. ` +
    `Workout at ${WORKOUT.time}: ${WORKOUT.title}, ${WORKOUT.exercises} exercises, about ${WORKOUT.minutes} min. ` +
    MEALS.map((m) => `${m.slot} at ${m.time}, ${m.dish}, ${m.kcal} kcal, ${m.protein} g protein${m.done ? ", done" : ""}.`).join(" ") +
    " Reminders read: Lunch in 1 hour, then Push day in 30 min.";

  return (
    <div className="relative isolate mx-auto lg:mr-6">
      <div aria-hidden="true" className="absolute -inset-x-8 inset-y-14 -z-10 rounded-[64px] bg-mist sm:-inset-x-20" />
      <div role="img" aria-label={label} className="relative">
        <div className="w-[300px] rounded-[50px] bg-ink p-[9px] shadow-[0_50px_100px_-40px_rgba(20,22,26,0.55)]">
          <div className="relative h-[640px] overflow-hidden rounded-[42px] bg-paper">
            <div className="flex h-11 items-center justify-between px-7 text-[13px] font-semibold tnum">
              <span>12:00</span>
              <span className="flex items-center gap-1">
                <CellSignalFullIcon weight="fill" className="size-3.5" />
                <WifiHighIcon weight="bold" className="size-3.5" />
                <BatteryFullIcon weight="fill" className="size-5" />
              </span>
            </div>
            <div className="absolute top-2.5 left-1/2 h-[26px] w-[88px] -translate-x-1/2 rounded-full bg-ink" />

            <div className="px-4 pt-1">
              <div className="px-0.5 text-[11px] text-ink-2">Monday, June 8</div>
              <div className={`px-0.5 text-[24px] leading-tight ${display}`}>Today</div>

              <div className="mt-2 grid grid-cols-7 gap-1">
                {DAYS.map(([d, n], i) => (
                  <div key={d} className={`flex flex-col items-center rounded-xl py-1.5 ${i === 1 ? "bg-ink text-paper" : "bg-mist"}`}>
                    <span className={`text-[8.5px] font-semibold uppercase ${i === 1 ? "text-paper/70" : "text-ink-2"}`}>{d}</span>
                    <span className="text-[13px] leading-tight font-semibold tnum">{n}</span>
                  </div>
                ))}
              </div>

              <div className="mt-2.5 space-y-2 rounded-[18px] bg-mist p-3">
                <Bar label="Calories" value={kcal} goal={TARGET.kcal} unit="kcal" />
                <Bar label="Protein" value={protein} goal={TARGET.protein} unit="g" />
              </div>

              <div className="mt-2 flex items-center gap-2.5 rounded-[18px] bg-ink p-3 text-paper">
                <span className={`grid size-8 shrink-0 place-items-center rounded-full bg-volt text-ink ${motion.lift}`}>
                  <BarbellIcon weight="bold" className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[10px] text-paper/60 tnum">{WORKOUT.time} · Workout</div>
                  <div className="text-[12.5px] leading-tight font-semibold">{WORKOUT.title}</div>
                  <div className="text-[10px] text-paper/60 tnum">
                    {WORKOUT.exercises} exercises · about {WORKOUT.minutes} min
                  </div>
                </div>
                <CaretRightIcon weight="bold" className="size-3.5 shrink-0 text-paper/60" />
              </div>

              {/* Today's meal slider: two meals in view, arrows for the others. */}
              <div className="mt-2.5 flex items-center justify-between px-0.5">
                <span className={`text-[14px] leading-tight ${display}`}>Meals</span>
                <span className="flex gap-1.5">
                  <span className="grid size-6 place-items-center rounded-full ring-1 ring-line opacity-40"><CaretLeftIcon weight="bold" className="size-3" /></span>
                  <span className="grid size-6 place-items-center rounded-full ring-1 ring-line"><CaretRightIcon weight="bold" className="size-3" /></span>
                </span>
              </div>
              <ol className="mt-1.5 grid grid-cols-2 gap-1.5">
                {MEALS.slice(0, 2).map((m) => (
                  <li key={m.slot}
                    className={`flex flex-col rounded-2xl p-2.5 ${m.done ? "bg-volt/10 ring-1 ring-volt" : m.next ? "ring-[1.5px] ring-ink" : "ring-1 ring-line"}`}>
                    <div className="flex items-center gap-1 text-[9.5px] font-medium text-ink-2 tnum">
                      {m.time} · {m.slot}
                      {m.next && <span className="rounded-full bg-volt px-1 text-[8.5px] leading-[14px] font-semibold text-ink">Next</span>}
                    </div>
                    <div className={`mt-0.5 text-[13px] leading-tight ${display}`}>{m.dish}</div>
                    <div className="mt-0.5 text-[10px] text-ink-2 tnum">{m.kcal} kcal · {m.protein} g protein</div>
                    <div className="mt-auto flex items-center justify-between pt-1.5">
                      <span className="text-[10.5px] font-semibold">Recipe</span>
                      <Tick done={!!m.done} animate className="size-6" />
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-2 flex items-center gap-2.5 rounded-[18px] px-3 py-2 ring-1 ring-line">
                <CameraPlusIcon className="size-4 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] leading-tight font-semibold">Ate something else?</div>
                  <div className="truncate text-[10px] text-ink-2">Snap it and Ascend AI counts it</div>
                </div>
                <CaretRightIcon weight="bold" className="size-3 shrink-0 text-ink-3" />
              </div>
            </div>

            <TabBar />
          </div>
        </div>
        <Notification
          title="Lunch in 1 hour"
          body="Grilled chicken salad. Start prepping now."
          className={`absolute inset-x-2.5 top-3 lg:-left-10 ${motion.notify}`}
        />
        {/* Takes turns with the lunch one, so it's only there with motion on. */}
        <div className="hidden motion-safe:block">
          <Notification
            title="Push day in 30 min"
            body="6 exercises, about 55 min. Videos inside."
            className={`absolute inset-x-2.5 top-3 lg:-left-10 ${motion.notifyNext}`}
          />
        </div>
      </div>
    </div>
  );
}

function Bar({ label, value, goal, unit }: { label: string; value: number; goal: number; unit: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-[11px]">
        <span>{label}</span>
        <span className="tnum">
          <span className="font-semibold">{value.toLocaleString("en-US")}</span>
          <span className="text-ink-2">
            {" "}
            / {goal.toLocaleString("en-US")} {unit}
          </span>
        </span>
      </div>
      <div className="mt-1 h-1.5 rounded-full bg-paper">
        <div className={`h-full rounded-full bg-volt ${motion.fill}`} style={{ width: `${Math.round((value / goal) * 100)}%` }} />
      </div>
    </div>
  );
}

const TABS = [
  { label: "Today", Icon: ForkKnifeIcon },
  { label: "Train", Icon: BarbellIcon },
  { label: "Ascend AI", Icon: SparkleIcon },
  { label: "Experts", Icon: ChatsCircleIcon },
  { label: "Me", Icon: UserCircleIcon },
];

// The app's own five tabs (src/app/app/_components/app-nav.tsx), Today on.
function TabBar() {
  return (
    <div className="absolute inset-x-0 bottom-0 border-t border-line bg-paper/95 px-2 pt-2 pb-6 backdrop-blur">
      <div className="grid grid-cols-5">
        {TABS.map(({ label, Icon }, i) => (
          <div key={label} className={`flex flex-col items-center gap-0.5 text-[9.5px] font-medium whitespace-nowrap ${i === 0 ? "text-ink" : "text-ink-3"}`}>
            <Icon weight={i === 0 ? "fill" : "regular"} className="size-5" />
            {label}
          </div>
        ))}
      </div>
      <div className="absolute bottom-2 left-1/2 h-1 w-24 -translate-x-1/2 rounded-full bg-ink" />
    </div>
  );
}
