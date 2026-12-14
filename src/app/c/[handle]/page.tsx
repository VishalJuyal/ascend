import { CheckCircleIcon as CheckCircle } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { ButtonLink, Logo } from "@/components/ui";
import { hasHours, KIND, type Expert } from "@/lib/experts";
import { admin } from "@/lib/supabase/server";

// A creator's (or any expert's) link-in-bio page: their face, the 7-day offer, and what Ascend gives.
// Static per handle; saveExpertProfile refreshes it after an edit.
export const revalidate = 3600;
export const generateStaticParams = async () => [];

const byHandle = cache(async (handle: string) => {
  const h = decodeURIComponent(handle).toLowerCase();
  if (!/^[a-z0-9_]{3,30}$/.test(h)) return null;
  const { data } = await admin().from("experts").select("*").eq("handle", h).eq("verified", true).maybeSingle<Expert>();
  return data;
});

export async function generateMetadata({ params }: PageProps<"/c/[handle]">): Promise<Metadata> {
  const e = await byHandle((await params).handle);
  if (!e) return {};
  const first = e.name.split(" ")[0];
  return {
    title: `${first}'s link: 7 days of Ascend free`,
    description: `Join Ascend through ${e.name}: an AI meal plan for your calories and protein, workouts and a form check. 7 days free, no card.`,
    alternates: { canonical: `/c/${e.handle}` },
  };
}

const GETS = [
  "A month of meals built for your calories and protein, with recipes and your allergies checked",
  "A workout week for the gym or home, with a video for every exercise",
  "Film a set and see every rep checked, with faults in red and a coach voice",
];

export default async function CreatorPage({ params }: PageProps<"/c/[handle]">) {
  const e = await byHandle((await params).handle);
  if (!e) notFound();
  const first = e.name.split(" ")[0];
  return (
    <main className="mx-auto w-full max-w-md px-5 py-6">
      <Logo />
      <div className="mt-10 flex flex-col items-center text-center">
        {e.photo_url ? (
          <Image src={e.photo_url} alt="" width={96} height={96} className="size-24 rounded-full object-cover" />
        ) : (
          <span className="grid size-24 place-items-center rounded-full bg-mist text-3xl font-bold">{e.name.slice(0, 1)}</span>
        )}
        <p className="mt-3 font-semibold">{e.name}</p>
        <p className="text-sm text-ink-2">{KIND[e.kind]} · {e.headline}</p>
        <h1 className="mt-6 text-[32px] leading-tight text-balance">7 days of Ascend free, with {first}&apos;s link</h1>
        <p className="mt-3 text-ink-2">Everyone else gets 3. Tell us your goal, and your plan is ready in a minute.</p>
      </div>
      {/* ref credits the signup to this creator and gives the 7 days (creditExpert) */}
      <ButtonLink href={`/start?ref=${e.id}`} size="lg" className="mt-6 w-full">Start my 7 free days</ButtonLink>
      <p className="mt-2 text-center text-xs text-ink-3">No card. 18+.</p>

      <ul className="mt-8 space-y-2">
        {GETS.map((g) => (
          <li key={g} className="flex gap-3 rounded-2xl border border-line p-4 text-[15px]">
            <CheckCircle size={22} weight="fill" aria-hidden="true" className="shrink-0" />
            {g}
          </li>
        ))}
      </ul>

      {e.bio && (
        <section className="mt-8 rounded-3xl bg-mist p-5">
          <h2 className="text-lg">From {first}</h2>
          <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed">{e.bio}</p>
          {hasHours(e.availability) && <p className="mt-3 text-sm text-ink-2">On the Coach plan you can also book 30-minute video calls with {first}.</p>}
        </section>
      )}
      <p className="mt-8 text-center text-sm"><Link href="/" className="font-semibold underline underline-offset-4">What is Ascend?</Link></p>
    </main>
  );
}
