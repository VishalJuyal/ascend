import type { Metadata } from "next";
import { Paywall } from "@/components/paywall";
import { Button, ButtonLink } from "@/components/ui";
import { appData } from "@/lib/app-data";
import { PLANS } from "@/lib/plans";
import { trialStats } from "@/lib/progress";
import { openPortal } from "./actions";
import { paywallProps } from "./paywall-props";

export const metadata: Metadata = { title: "Plans" };

export default async function UpgradePage({ searchParams }: PageProps<"/app/upgrade">) {
  const [{ user, access, plan, eaten, foods, sub }, { auth_error }] = await Promise.all([appData(), searchParams]);
  if (access.paid) {
    return (
      <div className="stagger">
        <h1 className="text-[30px] leading-tight">You&apos;re on {PLANS[access.plan!].name}</h1>
        {sub?.stripe_customer_id ? (
          <>
            <p className="mt-2 text-ink-2">Change plan, update your card or cancel in the billing portal.</p>
            <form action={openPortal} className="mt-6"><Button type="submit" variant="ink" size="lg">Manage billing</Button></form>
          </>
        ) : (
          <>
            <p className="mt-2 text-ink-2">
              It&apos;s a gift, so there&apos;s nothing to pay. You get everything: your meal plan and workouts, Ascend AI, form
              checks{PLANS[access.plan!].calls ? ` and ${PLANS[access.plan!].calls} expert calls a month` : ""}.
            </p>
            <div className="mt-6 grid gap-3">
              {PLANS[access.plan!].calls > 0 && <ButtonLink href="/app/experts" variant="ink" size="lg">Book an expert call</ButtonLink>}
              <ButtonLink href="/app/today" variant="ghost" size="lg">Back to today</ButtonLink>
            </div>
          </>
        )}
      </div>
    );
  }
  return <Paywall {...await paywallProps(user, auth_error)} trialOver={access.locked} stats={access.locked ? trialStats(plan, eaten, foods) : undefined} />;
}
