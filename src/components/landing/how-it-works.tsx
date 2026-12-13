import { TimerIcon } from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";
import { miniCard, Notification } from "./mockups";
import motion from "./motion.module.css";
import { container, display, SectionHeading } from "./section";

type Step = { title: string; text: string; label: string; visual: ReactNode };

const STEPS: Step[] = [
  {
    title: "Tell us your goal",
    text: "Lose fat, get lean or build muscle. Add your sex, age, height and weight. That’s it.",
    label: "The setup screen: goal Lose fat; about you: female, 36, 165 cm, 65 kg.",
    visual: <GoalForm />,
  },
  {
    title: "Get today’s plan, with recipes",
    text: "Four meals that fit your calories and protein. Each has a simple recipe with ingredients from any supermarket.",
    label: "A recipe card: veggie omelette and toast, 450 kcal, 31 g protein, ready in 15 minutes.",
    visual: <RecipeCard />,
  },
  {
    title: "Get a nudge before every meal",
    text: "Your phone pings an hour before each meal, in your own timezone, so there’s time to cook.",
    label: "A lock screen at 7:00 with a reminder: Breakfast in 1 hour. Veggie omelette and toast. Start prepping now.",
    visual: <LockScreen />,
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-16 py-20 sm:py-28">
      <div className={container}>
        <SectionHeading id="how-title" eyebrow="How it works" title="Set it up once. Eat well every day.">
          You answer a few questions. Ascend does the maths and the menu.
        </SectionHeading>
        <ol className="mt-12 grid gap-4 sm:mt-16 lg:grid-cols-3">
          {STEPS.map((step, i) => (
            <li key={step.title} className={`flex flex-col rounded-3xl bg-mist p-5 sm:p-6 ${motion.reveal}`}>
              <div role="img" aria-label={step.label} className="flex items-center lg:min-h-60">
                {step.visual}
              </div>
              <div className="mt-6 px-1 pb-1">
                <p className="text-sm font-semibold text-ink-2">Step {i + 1}</p>
                <h3 className="mt-1 text-xl">{step.title}</h3>
                <p className="mt-2 text-ink-2">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const caption = "text-[11px] font-semibold tracking-wider text-ink-2 uppercase";

function GoalForm() {
  return (
    <div className={`w-full ${miniCard}`}>
      <div className={caption}>Your goal</div>
      <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-[12px] font-semibold">
        <span className="rounded-lg bg-ink py-2 text-paper">Lose fat</span>
        <span className="rounded-lg bg-mist py-2">Get lean</span>
        <span className="rounded-lg bg-mist py-2">Build muscle</span>
      </div>
      <div className={`mt-4 ${caption}`}>About you</div>
      <div className="mt-2 grid grid-cols-4 gap-1.5 text-center text-[12px] font-medium tnum">
        {["Female", "36", "165 cm", "65 kg"].map((v) => (
          <span key={v} className="rounded-lg bg-mist py-2">
            {v}
          </span>
        ))}
      </div>
    </div>
  );
}

function RecipeCard() {
  return (
    <div className={`w-full ${miniCard}`}>
      <div className={`flex items-center justify-between ${caption}`}>
        <span>Breakfast · 8:00 am</span>
        <span className="flex items-center gap-1 normal-case tracking-normal">
          <TimerIcon className="size-3.5" />
          15 min
        </span>
      </div>
      <div className="mt-1.5 text-[16px] font-semibold">Veggie omelette + toast</div>
      <div className="mt-2 flex gap-1.5 text-[11px] font-semibold tnum">
        <span className="rounded-full bg-mist px-2 py-0.5">450 kcal</span>
        <span className="rounded-full bg-mist px-2 py-0.5">31 g protein</span>
      </div>
      <ul className="mt-3 space-y-1.5 border-t border-line pt-3 text-[12px] text-ink-2">
        {["3 eggs + 2 egg whites", "Spinach, pepper, onion", "1 tsp olive oil", "1 slice wholegrain toast"].map((item) => (
          <li key={item} className="flex items-center gap-2">
            <span className="size-1 rounded-full bg-ink-3" />
            {item}
          </li>
        ))}
      </ul>
    </div>
  );
}

function LockScreen() {
  return (
    <div className="w-full rounded-2xl bg-ink px-3 pt-4 pb-3 text-paper">
      <div className="text-center text-[11px] text-paper/60">Sunday</div>
      <div className={`text-center text-[44px] leading-none tnum ${display}`}>7:00</div>
      <Notification className="mt-5" title="Breakfast in 1 hour" body="Veggie omelette + toast. Start prepping now." />
    </div>
  );
}
