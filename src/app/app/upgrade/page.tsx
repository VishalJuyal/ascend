import type { Metadata } from "next";
import { headers } from "next/headers";
import { Paywall } from "@/components/paywall";
import { Button } from "@/components/ui";
import { appData } from "@/lib/app-data";
import { PLANS } from "@/lib/plans";
import { trialStats } from "@/lib/progress";
import { openPortal } from "./actions";

export const metadata: Metadata = { title: "Plans" };

export default async function UpgradePage() {
  const { access, plan, eaten, sub } = await appData();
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
          <p className="mt-2 text-ink-2">It&apos;s a gift, so there&apos;s nothing to pay.</p>
        )}
      </div>
    );
  }
  const currency = (await headers()).get("x-vercel-ip-country") === "IN" ? "inr" : "usd";
  return <Paywall currency={currency} trialOver={access.locked} stats={access.locked ? trialStats(plan, eaten) : undefined} />;
}
