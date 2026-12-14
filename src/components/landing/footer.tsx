import { Logo } from "@/components/ui";
import { EXPERT_APPLY_HREF } from "./experts";
import { container, textLink } from "./section";

const LINKS = [
  { href: "/plans/veg-high-protein-diet-plan", label: "Veg high-protein diet" },
  { href: "/plans/home-workout-for-women", label: "Home workout for women" },
  { href: "/plans/gym-workout-plan-for-men", label: "Gym plan for men" },
  { href: "/legal#privacy", label: "Privacy" },
  { href: "/legal#terms", label: "Terms" },
  { href: "/legal#refunds", label: "Refunds" },
  { href: "/legal#health", label: "Health disclaimer" },
  { href: EXPERT_APPLY_HREF, label: "Become an expert" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className={`${container} py-12 sm:py-14`}>
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Logo />
            <p className="mt-3 text-sm text-ink-2">Know exactly what to eat today.</p>
          </div>
          <nav aria-label="Footer">
            <ul className="grid grid-cols-2 gap-x-10 gap-y-3 text-sm text-ink-2 sm:flex sm:flex-wrap sm:justify-end sm:gap-x-7">
              {LINKS.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className={textLink}>
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-line pt-6 text-sm text-ink-2 sm:flex-row sm:justify-between">
          <p>© 2026 Ascend · 18+ only</p>
          <p>Ascend gives general wellness guidance, not medical advice.</p>
        </div>
      </div>
    </footer>
  );
}
