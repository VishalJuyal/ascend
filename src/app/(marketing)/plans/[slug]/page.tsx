import { ArrowRightIcon as ArrowRight, PlayCircleIcon as PlayCircle } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/landing/footer";
import { SiteHeader } from "@/components/landing/header";
import { container } from "@/components/landing/section";
import { ButtonLink } from "@/components/ui";
import { SLOTS, type Slot } from "@/lib/numbers";
import type { Library } from "@/lib/plan";
import { weekPlan, type Workout } from "@/lib/workouts";
import { PAGES } from "./pages";
import veg from "./veg-plan.json";

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(PAGES).map((slug) => ({ slug }));

export async function generateMetadata({ params }: PageProps<"/plans/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = PAGES[slug];
  return p ? { title: p.title, description: p.description, alternates: { canonical: `/plans/${slug}` } } : {};
}

export default async function PlanPage({ params }: PageProps<"/plans/[slug]">) {
  const { slug } = await params;
  const page = PAGES[slug];
  if (!page) notFound();
  const faq = {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: page.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <>
      <SiteHeader />
      <main id="main" className={`${container} max-w-3xl py-14 sm:py-20`}>
        <p className="text-sm font-semibold text-ink-2">Free plan</p>
        <h1 className="mt-3 text-4xl text-balance sm:text-5xl">{page.h1}</h1>
        <p className="mt-4 text-lg text-pretty text-ink-2">{page.intro}</p>
        <ButtonLink href="/start" size="lg" className="mt-7">
          Build mine free <ArrowRight aria-hidden="true" weight="bold" className="size-4.5" />
        </ButtonLink>

        {page.kind === "diet" ? <DietDay /> : <WorkoutWeek week={weekPlan(page.days, page.goal, page.sex, page.place)} />}

        <section aria-labelledby="faq-title" className="mt-16">
          <h2 id="faq-title" className="text-3xl">Questions</h2>
          <dl className="mt-4 border-b border-line">
            {page.faqs.map((f) => (
              <div key={f.q} className="border-t border-line py-5">
                <dt className="text-lg font-semibold">{f.q}</dt>
                <dd className="mt-2 text-pretty text-ink-2">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="cta-title" className="mt-16 rounded-3xl bg-ink p-6 text-paper sm:p-8">
          <h2 id="cta-title" className="text-3xl">Get a plan built for you</h2>
          <p className="mt-2 text-paper/70">Your calories, your protein, your meals and your workouts. 3 days free, no card.</p>
          <ButtonLink href="/start" size="lg" className="mt-6">Build my plan</ButtonLink>
        </section>

        <nav aria-labelledby="more-title" className="mt-16">
          <h2 id="more-title" className="text-xl">More free plans</h2>
          <ul className="mt-3 space-y-2">
            {Object.entries(PAGES).filter(([s]) => s !== slug).map(([s, p]) => (
              <li key={s}><Link href={`/plans/${s}`} className="font-semibold underline underline-offset-4">{p.h1}</Link></li>
            ))}
          </ul>
        </nav>
      </main>
      <SiteFooter />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq).replace(/</g, "\\u003c") }} />
    </>
  );
}

const SLOT_NAME: Record<Slot, string> = { breakfast: "Breakfast", lunch: "Lunch", snack: "Snack", dinner: "Dinner" };

function DietDay() {
  const lib = veg.library as Library;
  const day = SLOTS.map((s) => [s, lib[s][veg.day[s]]] as const);
  const total = (k: "kcal" | "protein_g") => day.reduce((a, [, m]) => a + m[k], 0);
  return (
    <section aria-labelledby="day-title" className="mt-16">
      <h2 id="day-title" className="text-3xl">One day of meals</h2>
      <p className="mt-2 text-ink-2 tnum">
        {total("kcal").toLocaleString("en-US")} kcal and {total("protein_g")} g protein. Her targets, worked out in code: {veg.targets.kcal.toLocaleString("en-US")} kcal and {veg.targets.protein} g protein.
      </p>
      <ol className="mt-6 space-y-4">
        {day.map(([slot, m]) => (
          <li key={slot} className="rounded-3xl border border-line p-5">
            <p className="text-sm font-semibold text-ink-2">{SLOT_NAME[slot]}</p>
            <h3 className="mt-1 text-xl">{m.name}</h3>
            <p className="mt-1 text-sm text-ink-2 tnum">
              {m.kcal} kcal · {m.protein_g} g protein · {m.carbs_g} g carbs · {m.fat_g} g fat · {m.prep_min} min
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px] marker:text-ink-3">
              {m.ingredients.map((i, n) => <li key={n}>{i.qty} {i.item}</li>)}
            </ul>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-semibold">How to make it</summary>
              <ol className="mt-2 list-decimal space-y-1 pl-5 text-[15px] text-ink-2">{m.steps.map((s, n) => <li key={n}>{s}</li>)}</ol>
            </details>
          </li>
        ))}
      </ol>
      <h3 className="mt-10 text-xl">More dishes from the same plan</h3>
      <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-[15px] sm:grid-cols-2">
        {SLOTS.flatMap((s) => lib[s].filter((_, i) => i !== veg.day[s]).map((m) => (
          <li key={`${s}-${m.name}`}>{m.name} <span className="text-ink-3 tnum">· {m.protein_g} g protein</span></li>
        )))}
      </ul>
      <p className="mt-4 text-xs text-ink-3">Calories and protein per dish are estimates. Check the labels on packaged food.</p>
    </section>
  );
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

function WorkoutWeek({ week }: { week: (Workout | null)[] }) {
  return (
    <section aria-labelledby="week-title" className="mt-16">
      <h2 id="week-title" className="text-3xl">The week</h2>
      <ol className="mt-6 space-y-4">
        {week.map((w, i) =>
          w ? (
            <li key={DAYS[i]} className="rounded-3xl border border-line p-5">
              <p className="text-sm font-semibold text-ink-2">{DAYS[i]} · {w.minutes} min</p>
              <h3 className="mt-1 text-xl">{w.title}</h3>
              <p className="text-sm text-ink-2">{w.focus}</p>
              <ol className="mt-3 divide-y divide-line">
                {w.items.map((it) => (
                  <li key={it.key} className="flex items-center justify-between gap-3 py-2.5">
                    <span>
                      <span className="font-semibold">{it.name}</span>
                      <span className="block text-sm text-ink-2 tnum">{it.dose}</span>
                    </span>
                    <a href={`https://www.youtube.com/watch?v=${it.video}`} target="_blank" rel="noopener noreferrer" aria-label={`Watch how to do: ${it.name}`}
                      className="grid size-11 shrink-0 place-items-center rounded-full hover:bg-mist focus-visible:outline-2 focus-visible:outline-ink">
                      <PlayCircle size={28} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ol>
            </li>
          ) : (
            <li key={DAYS[i]} className="rounded-3xl bg-mist px-5 py-3 text-ink-2">
              <span className="font-semibold text-ink">{DAYS[i]}</span> · Rest
            </li>
          ),
        )}
      </ol>
    </section>
  );
}
