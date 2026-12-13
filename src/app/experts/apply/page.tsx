import type { Metadata } from "next";
import { Logo } from "@/components/ui";
import { PAYOUT } from "@/lib/experts";
import { ApplyForm } from "./apply-form";

export const metadata: Metadata = { title: "Become an expert", description: "Coaches, dietitians and doctors: get paid for every 30-minute call." };

export default function ApplyPage() {
  return (
    <main className="mx-auto w-full max-w-md px-5 py-6">
      <Logo />
      <h1 className="mt-10 text-[32px] leading-tight">Get paid for every call you take</h1>
      <p className="mt-3 text-ink-2">
        Ascend members book 30-minute video calls with verified coaches, dietitians and doctors. You set your hours; we bring the people and
        handle payments.
      </p>
      <dl className="mt-6 grid grid-cols-2 gap-3">
        {(["new", "rising", "top", "doctor"] as const).map((t) => (
          <div key={t} className="rounded-2xl bg-mist p-4">
            <dt className="text-sm text-ink-2">{PAYOUT[t].label}</dt>
            <dd className="text-xl font-extrabold tnum">${PAYOUT[t].usd}<span className="text-sm font-normal text-ink-2"> / ₹{PAYOUT[t].inr}</span></dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-ink-3">
        Per completed call. New: your first 20 calls. Rising: 20+ calls, 4.3+ rating. Top: 100+ calls, 4.7+. Creators also earn 20% of each
        referred member&apos;s first month.
      </p>
      <ApplyForm />
    </main>
  );
}
