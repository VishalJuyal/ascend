import Link from "next/link";
import { ButtonLink, Logo } from "@/components/ui";
import { container, textLink } from "./section";

const LINKS = [
  { href: "/#how-it-works", label: "How it works" },
  { href: "/#workouts", label: "Workouts" },
  { href: "/#pricing", label: "Pricing" },
  { href: "/#experts", label: "Experts" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/85 backdrop-blur-md">
      <div className={`${container} flex h-16 items-center gap-5 sm:gap-8`}>
        <Logo />
        {/* On phones the page is one short scroll, so the header keeps only the action. */}
        <nav aria-label="Main" className="ml-auto hidden sm:block">
          <ul className="flex items-center gap-7 text-[15px] font-medium text-ink-2">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={textLink}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {/* Signed in already: straight into the app. Signed out: /app sends them to /start, where Google signs them in. */}
        <Link href="/app/today" prefetch={false} className={`ml-auto text-[15px] font-semibold sm:ml-0 ${textLink}`}>
          Sign in
        </Link>
        <ButtonLink href="/start">
          Start free
        </ButtonLink>
      </div>
    </header>
  );
}
