import {
  ArrowsClockwiseIcon,
  BellSimpleIcon,
  GlobeHemisphereWestIcon,
  ProhibitIcon,
  SealCheckIcon,
  SparkleIcon,
  VideoCameraIcon,
  XIcon,
} from "@phosphor-icons/react/dist/ssr";
import type { ReactNode } from "react";
import { miniCard, Tick } from "./mockups";
import motion from "./motion.module.css";
import { container, SectionHeading } from "./section";

export function Features() {
  return (
    <section id="what-you-get" aria-labelledby="features-title" className="bg-mist py-20 sm:py-28">
      <div className={container}>
        <SectionHeading id="features-title" eyebrow="What you get" title="The plan does the thinking. You do the eating." />
        <ul className="mt-12 grid gap-4 sm:mt-16 sm:grid-cols-2 lg:grid-cols-6">
          <Feature
            wide
            className="sm:col-span-2 lg:col-span-4"
            title="Your daily plan, with recipes and swaps"
            text="Breakfast, lunch, a snack and dinner, each with a recipe. A month brings 28 dishes, and none comes back within 3 days. Not in the mood for one? Swap it for a dish with the same numbers."
            label="Lunch is a grilled chicken salad, 610 kcal and 46 g protein. Two swaps with about the same numbers: tuna pasta salad, and tofu stir-fry with rice."
            visual={<Swaps />}
          />
          <Feature
            className="lg:col-span-2"
            title="Allergies checked by code"
            text="The AI writes your dishes. Then code checks every ingredient against your allergies and diet. A dish that fails is replaced before you see it."
            label="Allergies: peanut and shellfish. Veggie omelette and toast passed. Salmon, rice and greens passed. Chicken satay bowl had peanut and was replaced."
            visual={<AllergyCheck />}
          />
          <Feature
            className="lg:col-span-2"
            title="A reminder an hour before"
            text="Every meal gets a nudge on your phone, in your own timezone. Enough time to cook instead of ordering in."
            label="Reminders at 7:00 am, 12:00 pm, 3:30 pm and 7:00 pm, each an hour before a meal, in your timezone."
            visual={<Reminders />}
          />
          <Feature
            className="lg:col-span-2"
            title="Real experts, when you want one"
            text="Verified coaches, dietitians and doctors. Book a 30-minute video call. Doctors give wellness advice, not prescriptions."
            label="An expert card: Maya Brooks, registered dietitian, verified. A button to book a 30-minute call."
            visual={<ExpertCard />}
          />
          <Feature
            className="lg:col-span-2"
            title="Ascend AI, your coach in chat"
            text="It already knows your plan, your goal and today's meals. Ask for a swap, a pre-gym meal or form tips, and get a short, straight answer."
            label="A chat with Ascend AI. You: Eating out tonight. What should I order? Ascend AI: Grilled chicken or fish with veg, and skip the fries. That's close to tonight's dinner, about 600 kcal and 35 g protein."
            visual={<AskAi />}
          />
        </ul>
      </div>
    </section>
  );
}

type FeatureProps = { title: string; text: string; label: string; visual: ReactNode; className: string; wide?: boolean };

// Text on top and the visual pinned to the bottom, so titles line up across a row. `wide` puts them side by side.
function Feature({ title, text, label, visual, className, wide = false }: FeatureProps) {
  return (
    <li
      className={`flex flex-col gap-6 rounded-3xl bg-paper p-6 ring-1 ring-line sm:p-7 ${wide ? "md:flex-row md:items-center md:gap-10" : ""} ${motion.reveal} ${className}`}
    >
      <div className={wide ? "md:flex-1" : ""}>
        <h3 className="text-xl">{title}</h3>
        <p className="mt-2 text-pretty text-ink-2">{text}</p>
      </div>
      <div role="img" aria-label={label} className={`flex flex-1 items-end ${wide ? "md:flex-none" : ""}`}>
        {visual}
      </div>
    </li>
  );
}

const panel = "w-full rounded-2xl bg-mist p-3.5";
const caption = "px-1 text-[11px] font-semibold text-ink-2";

function Swaps() {
  return (
    <div className={`${panel} md:w-[300px]`}>
      <div className={miniCard}>
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold tracking-wider text-ink-2 uppercase">Lunch · 1:00 pm</span>
          <span className="flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-paper">
            <ArrowsClockwiseIcon weight="bold" className="size-3" />
            Swap
          </span>
        </div>
        <div className="mt-1 text-[15px] font-semibold">Grilled chicken salad</div>
        <div className="text-[12px] text-ink-2 tnum">610 kcal · 46 g protein</div>
      </div>
      <div className={`mt-3 ${caption}`}>Same numbers, different dish</div>
      <div className="mt-2 space-y-1.5">
        {[
          ["Tuna pasta salad", "620 kcal · 44 g"],
          ["Tofu stir-fry + rice", "600 kcal · 42 g"],
        ].map(([dish, numbers]) => (
          <div key={dish} className="flex items-center justify-between gap-3 rounded-xl bg-paper px-3.5 py-2.5 ring-1 ring-line">
            <span className="text-[13px] font-semibold">{dish}</span>
            <span className="text-[12px] text-ink-2 tnum">{numbers}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AllergyCheck() {
  return (
    <div className={panel}>
      <div className="flex flex-wrap gap-1.5">
        {["Peanut", "Shellfish"].map((a) => (
          <span key={a} className="inline-flex items-center gap-1 rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-paper">
            <ProhibitIcon weight="bold" className="size-3" />
            {a}
          </span>
        ))}
      </div>
      <ul className="mt-3 space-y-1.5 text-[12px] font-medium">
        {["Veggie omelette + toast", "Salmon, rice + greens"].map((dish) => (
          <li key={dish} className="flex items-center gap-2 rounded-xl bg-paper px-3 py-2">
            <Tick done className="size-5" />
            {dish}
          </li>
        ))}
        <li className="flex items-center gap-2 rounded-xl bg-paper px-3 py-2 text-ink-2">
          <span className="grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] border-line">
            <XIcon weight="bold" className="size-2.5" />
          </span>
          <span className="line-through">Chicken satay bowl</span>
          <span className="ml-auto text-[11px] whitespace-nowrap">peanut · replaced</span>
        </li>
      </ul>
    </div>
  );
}

function Reminders() {
  return (
    <div className={panel}>
      <ul className="space-y-1.5 text-[12px]">
        {[
          ["7:00 am", "Breakfast"],
          ["12:00 pm", "Lunch"],
          ["3:30 pm", "Snack"],
          ["7:00 pm", "Dinner"],
        ].map(([time, meal], i) => (
          <li key={meal} className={`flex items-center gap-2.5 rounded-xl px-3 py-2 ${i === 1 ? "bg-ink text-paper" : "bg-paper"}`}>
            <BellSimpleIcon weight={i === 1 ? "fill" : "regular"} className="size-3.5" />
            <span className="w-14 font-semibold tnum">{time}</span>
            {meal} in 1 hour
          </li>
        ))}
      </ul>
      <div className={`mt-2.5 flex items-center gap-1.5 ${caption}`}>
        <GlobeHemisphereWestIcon className="size-3.5" />
        Times follow your timezone
      </div>
    </div>
  );
}

function ExpertCard() {
  return (
    <div className={panel}>
      <div className={miniCard}>
        <div className="flex items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-ink text-[13px] font-bold text-paper">MB</span>
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[14px] font-semibold">
              Maya Brooks
              <SealCheckIcon weight="fill" className="size-4" />
            </div>
            <div className="text-[12px] text-ink-2">Registered dietitian · Verified</div>
          </div>
        </div>
        <span className="mt-3 flex items-center justify-center gap-1.5 rounded-full bg-ink py-2 text-[12px] font-semibold text-paper">
          <VideoCameraIcon className="size-3.5" />
          Book 30 min
        </span>
      </div>
      <div className={`mt-2.5 ${caption}`}>Next free slot: today, 6:30 pm</div>
    </div>
  );
}

// A question and its answer; with motion, the answer is typed out while the card scrolls up the screen.
function AskAi() {
  return (
    <div className={`${panel} ${motion.chat}`}>
      <div className={`flex items-center gap-1.5 ${caption}`}>
        <SparkleIcon weight="fill" className="size-3.5" />
        Ascend AI
      </div>
      <p className={`mt-2.5 ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-md bg-ink px-3.5 py-2.5 text-[13px] text-paper ${motion.ask}`}>
        Eating out tonight. What should I order?
      </p>
      <div className="relative mt-2 max-w-[90%]">
        <span aria-hidden="true" className={`absolute top-0 left-0 flex gap-1 rounded-2xl rounded-bl-md bg-paper px-3.5 py-3.5 opacity-0 ${motion.typing}`}>
          {[0, 1, 2].map((i) => (
            <span key={i} className="size-1.5 rounded-full bg-ink-3" />
          ))}
        </span>
        <p className={`w-fit rounded-2xl rounded-bl-md bg-paper px-3.5 py-2.5 text-[13px] ${motion.answer}`}>
          Grilled chicken or fish with veg, and skip the fries. That&apos;s close to tonight&apos;s dinner, about 600 kcal and
          35 g protein.
        </p>
      </div>
    </div>
  );
}
