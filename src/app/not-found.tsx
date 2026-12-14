import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/landing/footer";
import { SiteHeader } from "@/components/landing/header";
import { container } from "@/components/landing/section";
import { Oops } from "@/components/oops";
import { ButtonLink } from "@/components/ui";

export const metadata: Metadata = { title: "Page not found" };

const PLACES = [
  { href: "/sample", title: "A sample day", text: "See a real meal plan" },
  { href: "/plans/veg-high-protein-diet-plan", title: "Veg high-protein diet", text: "130 g protein, no meat" },
  { href: "/plans/home-workout-for-women", title: "Home workout for women", text: "4 days, no equipment" },
  { href: "/plans/gym-workout-plan-for-men", title: "Gym plan for men", text: "5 days to build muscle" },
];

// Any unknown URL, and notFound() outside the app (a creator link that doesn't exist, an old plan page).
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className={`${container} flex flex-1 flex-col items-center py-16 sm:py-24`}>
        <Oops code={404} title="This page is on a rest day">
          <p className="mt-4 max-w-md text-lg text-pretty text-ink-2">
            The link may be old or mistyped. Your plan is safe and right where you left it.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/" size="lg">Back to home</ButtonLink>
            <ButtonLink href="/app/today" size="lg" variant="ghost">Open my plan</ButtonLink>
          </div>
        </Oops>
        <nav aria-labelledby="places-title" className="mt-16 w-full max-w-3xl">
          <h2 id="places-title" className="text-center text-sm font-semibold text-ink-2">Or pick up from here</h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {PLACES.map((p) => (
              <li key={p.href}>
                <Link href={p.href} className="block rounded-3xl border border-line p-5 transition hover:border-ink focus-visible:outline-2 focus-visible:outline-ink">
                  <span className="block text-lg font-semibold">{p.title}</span>
                  <span className="block text-sm text-ink-2">{p.text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </main>
      <SiteFooter />
    </>
  );
}
