import {
  ArrowRightIcon,
  BarbellIcon,
  BatteryFullIcon,
  CellSignalFullIcon,
  ChatsCircleIcon,
  ForkKnifeIcon,
  UserCircleIcon,
  WifiHighIcon,
} from "@phosphor-icons/react/dist/ssr";
import { ButtonLink } from "@/components/ui";
import { Notification, Tick } from "./mockups";
import motion from "./motion.module.css";
import { container, display } from "./section";

type Meal = { time: string; slot: string; dish: string; kcal: number; protein: number; done?: boolean; next?: boolean };

// One realistic day for a 36-year-old woman, 165 cm, 65 kg, losing fat: 1,850 kcal and 130 g protein.
const TARGET = { kcal: 1850, protein: 130 };
const MEALS: Meal[] = [
  { time: "8:00 am", slot: "Breakfast", dish: "Veggie omelette + toast", kcal: 450, protein: 31, done: true },
  { time: "1:00 pm", slot: "Lunch", dish: "Grilled chicken salad", kcal: 610, protein: 46, next: true },
  { time: "4:30 pm", slot: "Snack", dish: "Greek yogurt + berries", kcal: 200, protein: 18 },
  { time: "8:00 pm", slot: "Dinner", dish: "Salmon, rice + greens", kcal: 590, protein: 35 },
];

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="overflow-clip">
      <div
        className={`${container} grid items-center gap-16 pt-12 pb-20 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-10 lg:pt-20 lg:pb-24`}
      >
        <div className="max-w-xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-mist px-3.5 py-1.5 text-[13px] font-semibold text-ink-2">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-volt ring-[3px] ring-volt/35" />
            Meal plans for fat loss and muscle
          </p>
          <h1 id="hero-title" className="mt-6 text-[2.75rem] leading-[1.02] sm:text-6xl lg:text-7xl">
            Know exactly what to eat today.
          </h1>
          <p className="mt-6 max-w-lg text-lg text-pretty text-ink-2 sm:text-xl">
            Tell us your goal and your body. In under a minute you get a full day of meals that fit your calories and
            protein, with simple recipes. Your phone nudges you an hour before each one.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
            <ButtonLink href="/start" size="lg">
              Build my plan
              <ArrowRightIcon aria-hidden="true" weight="bold" className="size-4.5" />
            </ButtonLink>
            <p className="text-sm font-medium text-ink-2">3 days free · no card</p>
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
    `The Ascend app on a phone. Today: ${kcal} of ${TARGET.kcal} kcal and ${protein} of ${TARGET.protein} g protein eaten. ` +
    MEALS.map((m) => `${m.slot} at ${m.time}, ${m.dish}, ${m.kcal} kcal, ${m.protein} g protein${m.done ? ", done" : ""}.`).join(" ") +
    " A reminder reads: Lunch in 1 hour.";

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

            <div className="px-4 pt-3">
              <div className="flex items-end justify-between px-1">
                <div>
                  <div className="text-[12px] font-medium text-ink-2">Sunday</div>
                  <div className={`text-[26px] leading-tight ${display}`}>Today</div>
                </div>
                <div className="grid size-9 place-items-center rounded-full bg-mist text-[13px] font-semibold">S</div>
              </div>

              <div className="mt-3 space-y-3 rounded-[20px] bg-ink p-4 text-paper">
                <Bar label="Calories" value={kcal} goal={TARGET.kcal} unit="kcal" />
                <Bar label="Protein" value={protein} goal={TARGET.protein} unit="g" />
              </div>

              <ol className="mt-3 space-y-2">
                {MEALS.map((m) => (
                  <li
                    key={m.slot}
                    className={`flex items-center gap-3 rounded-2xl px-3.5 py-3 ${m.next ? "ring-[1.5px] ring-ink" : "ring-1 ring-line"}`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-2 tnum">
                        {m.time} · {m.slot}
                        {m.next && <span className="rounded-full bg-volt px-1.5 text-[10px] leading-4 text-ink">Next</span>}
                      </div>
                      <div className="mt-0.5 text-[14px] leading-tight font-semibold">{m.dish}</div>
                      <div className="mt-0.5 text-[12px] text-ink-2 tnum">
                        {m.kcal} kcal · {m.protein} g protein
                      </div>
                    </div>
                    <Tick done={!!m.done} animate />
                  </li>
                ))}
              </ol>
            </div>

            <TabBar />
          </div>
        </div>
        <Notification
          title="Lunch in 1 hour"
          body="Grilled chicken salad. Start prepping now."
          className={`absolute inset-x-2.5 top-3 lg:-left-10 ${motion.notify}`}
        />
      </div>
    </div>
  );
}

function Bar({ label, value, goal, unit }: { label: string; value: number; goal: number; unit: string }) {
  return (
    <div>
      <div className="flex items-baseline justify-between text-[12px]">
        <span className="text-paper/70">{label}</span>
        <span className="font-semibold tnum">
          {value.toLocaleString("en-US")}
          <span className="font-normal text-paper/55">
            {" "}
            / {goal.toLocaleString("en-US")} {unit}
          </span>
        </span>
      </div>
      <div className="mt-1.5 h-1.5 rounded-full bg-paper/15">
        <div className={`h-full rounded-full bg-volt ${motion.fill}`} style={{ width: `${Math.round((value / goal) * 100)}%` }} />
      </div>
    </div>
  );
}

const TABS = [
  { label: "Today", Icon: ForkKnifeIcon },
  { label: "Train", Icon: BarbellIcon },
  { label: "Experts", Icon: ChatsCircleIcon },
  { label: "Me", Icon: UserCircleIcon },
];

function TabBar() {
  return (
    <div className="absolute inset-x-0 bottom-0 border-t border-line bg-paper/95 px-5 pt-2.5 pb-6">
      <div className="flex justify-between">
        {TABS.map(({ label, Icon }, i) => (
          <div key={label} className={`flex w-12 flex-col items-center gap-0.5 text-[10px] font-semibold ${i === 0 ? "text-ink" : "text-ink-3"}`}>
            <Icon weight={i === 0 ? "fill" : "regular"} className="size-5" />
            {label}
          </div>
        ))}
      </div>
      <div className="absolute bottom-2 left-1/2 h-1 w-24 -translate-x-1/2 rounded-full bg-ink" />
    </div>
  );
}
