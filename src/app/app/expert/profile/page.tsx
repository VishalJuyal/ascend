import type { Metadata } from "next";
import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import { DeleteButton } from "@/components/delete-button";
import { ExpertSummary } from "@/components/expert-card";
import { ButtonLink } from "@/components/ui";
import { expertData } from "@/lib/app-data";
import { slotsToRange, WEEK } from "@/lib/experts";
import { PlanSwitch } from "../_components/plan-switch";
import { ProfileForm, type Hours } from "../_components/profile-form";

export const metadata: Metadata = { title: "Profile" };

export default async function ExpertProfilePage() {
  const { expert, hasPlan } = await expertData();
  // The saved zone stays selectable even if this runtime spells it differently (Asia/Kolkata vs Asia/Calcutta).
  const zones = Intl.supportedValuesOf("timeZone");
  if (!zones.includes(expert.timezone)) zones.unshift(expert.timezone);
  const hours = Object.fromEntries(WEEK.map((d) => [d, slotsToRange(expert.availability[d])])) as Hours;

  return (
    <div className="stagger space-y-5">
      {hasPlan && <PlanSwitch />}
      <header className="flex items-start justify-between gap-3">
        <h1 className="text-[30px] leading-tight">Profile</h1>
        <ButtonLink href={expert.handle ? `/c/${expert.handle}` : `/experts/${expert.id}`} variant="ghost">See my page</ButtonLink>
      </header>

      <section className="rounded-3xl border border-line p-5">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-2">How members see you</p>
        <ExpertSummary e={expert} />
      </section>

      <ProfileForm zones={zones} initial={{
        name: expert.name, handle: expert.handle ?? "", headline: expert.headline, bio: expert.bio, languages: expert.languages.join(", "), timezone: expert.timezone, hours,
      }} />

      <section className="space-y-3 px-1">
        {!hasPlan && <Link href="/start" prefetch={false} className="block text-sm font-semibold">Get my own meal plan</Link>}
        <form action={signOut}><button className="text-sm font-semibold">Sign out</button></form>
        <DeleteButton />
      </section>
    </div>
  );
}
