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
      <div className={`${container} flex h-16 items-center gap-8`}>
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
        <ButtonLink href="/start" className="ml-auto sm:ml-0">
          Start free
        </ButtonLink>
      </div>
    </header>
  );
}
