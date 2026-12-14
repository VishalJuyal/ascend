import { ArrowRightIcon, SealCheckIcon, UsersThreeIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { btn } from "@/components/ui";
import { PAYOUT } from "@/lib/experts";
import { money } from "./money";
import motion from "./motion.module.css";
import { container, display, SectionHeading } from "./section";

export const EXPERT_APPLY_HREF = "/experts/apply";

const TIERS: { tier: keyof typeof PAYOUT; rule: string }[] = [
  { tier: "new", rule: "Your first 20 calls" },
  { tier: "rising", rule: "20+ calls, rated 4.3 or higher" },
  { tier: "top", rule: "100+ calls, rated 4.7 or higher" },
  { tier: "doctor", rule: "Licensed doctors, wellness advice only" },
];

export function Experts() {
  return (
    <section id="experts" aria-labelledby="experts-title" className="scroll-mt-16 bg-ink py-20 text-paper sm:py-28">
      <div className={`${container} grid items-start gap-14 lg:grid-cols-2 lg:gap-20`}>
        <div>
          <SectionHeading dark id="experts-title" eyebrow="Become an expert" title="Coach on Ascend. Get paid for every call.">
            Coaches, dietitians and doctors help members over 30-minute video calls. You’re paid for each
            completed call, and your rate goes up as you grow.
          </SectionHeading>
          <ul className={`mt-10 space-y-6 ${motion.reveal}`}>
            <li className="flex gap-4">
              <SealCheckIcon aria-hidden="true" className="mt-0.5 size-6 shrink-0" />
              <div>
                <h3 className="text-lg">Verified before you go live</h3>
                <p className="mt-1 text-paper/70">We check your ID and certificate, or a creator’s channels. Doctors also need a valid licence.</p>
              </div>
            </li>
            <li className="flex gap-4">
              <UsersThreeIcon aria-hidden="true" className="mt-0.5 size-6 shrink-0" />
              <div>
                <h3 className="text-lg">Bring your audience</h3>
                <p className="mt-1 text-paper/70">Creators get their own short link. Their followers get 7 days free, and they earn 20% of each referred user’s first month.</p>
              </div>
            </li>
          </ul>
          <Link href={EXPERT_APPLY_HREF} className={`${btn({ size: "lg" })} mt-10 focus-visible:outline-paper!`}>
            Apply to be an expert
            <ArrowRightIcon aria-hidden="true" weight="bold" className="size-4.5" />
          </Link>
        </div>

        <div className={`rounded-3xl bg-paper/5 p-6 ring-1 ring-paper/10 sm:p-8 ${motion.reveal}`}>
          <h3 id="pay-title" className="text-xl">
            What you earn per call
          </h3>
          <p className="mt-1 text-paper/70">For each completed 30-minute call.</p>
          <table aria-labelledby="pay-title" className="mt-6 w-full text-left">
            <thead>
              <tr className="text-[13px] text-paper/60">
                <th scope="col" className="pb-3 font-medium">
                  Level
                </th>
                <th scope="col" className="pb-3 text-right font-medium">
                  Global
                </th>
                <th scope="col" className="pb-3 pl-4 text-right font-medium">
                  India
                </th>
              </tr>
            </thead>
            <tbody>
              {TIERS.map(({ tier, rule }) => (
                <tr key={tier} className="border-t border-paper/10">
                  <th scope="row" className="py-4 pr-4 font-normal">
                    <span className="block font-semibold">{PAYOUT[tier].label}</span>
                    <span className="block text-sm text-paper/60">{rule}</span>
                  </th>
                  <td className={`py-4 text-right text-2xl tnum ${display}`}>{money("global", PAYOUT[tier].usd)}</td>
                  <td className={`py-4 pl-4 text-right text-2xl tnum ${display}`}>{money("india", PAYOUT[tier].inr)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
