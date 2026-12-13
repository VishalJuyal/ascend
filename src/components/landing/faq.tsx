import { PlusIcon } from "@phosphor-icons/react/dist/ssr";
import { ButtonLink } from "@/components/ui";
import { PLANS } from "@/lib/plans";
import { money } from "./money";
import motion from "./motion.module.css";
import { container, SectionHeading } from "./section";

const FAQS = [
  {
    q: "Is Ascend free?",
    a: `You get the full app free for 3 days, and we don’t ask for a card. After that, Pro is ${money("global", PLANS.pro_monthly.usd)} a month or ${money("global", PLANS.pro_yearly.usd)} a year.`,
  },
  {
    q: "How do you work out my calories and protein?",
    a: "In code, not by guessing. We estimate your daily energy needs with the Mifflin-St Jeor formula, adjust them for your goal and set protein per kilo of body weight. Calories never go below a safe minimum. The AI only writes dishes to fit those numbers.",
  },
  {
    q: "How do you handle allergies and diets?",
    a: "Tell us your allergies and your diet, such as vegetarian or vegan. The AI writes each dish, then our code checks every ingredient against your list. A dish that fails is replaced before you see it. Still check the labels on packaged food.",
  },
  {
    q: "Is this medical advice?",
    a: "No. Ascend gives general wellness guidance. Doctors on Ascend give wellness advice only and don’t prescribe. If you’re pregnant, have a health condition or take regular medication, talk to your own doctor before you change how you eat.",
  },
  {
    q: "Can I cancel anytime?",
    a: "Yes. Cancel from your account whenever you like, and you won’t be charged again.",
  },
  {
    q: "What’s your refund policy?",
    a: "If Ascend isn’t right for you, ask for a refund within 7 days of a payment. If you live in the EU or UK, you have 14 days.",
  },
  {
    q: "Is there India pricing?",
    a: `Yes. In India, Pro is ${money("india", PLANS.pro_monthly.inr)} a month or ${money("india", PLANS.pro_yearly.inr)} a year, Coach is ${money("india", PLANS.coach_monthly.inr)} a month and Coach Max is ${money("india", PLANS.max_monthly.inr)} a month. Switch the pricing above to India to see every plan.`,
  },
];

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="scroll-mt-16 py-20 sm:py-28">
      <div className={`${container} grid gap-12 lg:grid-cols-[1fr_1.5fr] lg:gap-20`}>
        <div>
          <SectionHeading id="faq-title" eyebrow="FAQ" title="Questions, answered.">
            Still not sure? Try it for 3 days. It’s free, and there’s no card to enter.
          </SectionHeading>
          <ButtonLink href="/start" size="lg" className="mt-8">
            Build my plan
          </ButtonLink>
        </div>
        <div className={`border-b border-line ${motion.reveal}`}>
          {FAQS.map(({ q, a }) => (
            <details key={q} className="group border-t border-line">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 rounded-sm py-5 text-lg font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink [&::-webkit-details-marker]:hidden">
                {q}
                <PlusIcon aria-hidden="true" weight="bold" className="size-5 shrink-0 transition-transform duration-200 group-open:rotate-45" />
              </summary>
              <p className="max-w-2xl pr-10 pb-6 text-pretty text-ink-2">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
