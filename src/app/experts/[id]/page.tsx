import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { ExpertSummary } from "@/components/expert-card";
import { ButtonLink, Logo } from "@/components/ui";
import { KIND, type Expert } from "@/lib/experts";
import { admin } from "@/lib/supabase/server";

// The page experts share. Static per expert; saveExpertProfile refreshes it after an edit.
export const revalidate = 3600;
export const generateStaticParams = async () => [];

const verifiedExpert = cache(async (id: string) => {
  if (!z.uuid().safeParse(id).success) return null;
  const { data } = await admin().from("experts").select("*").eq("id", id).eq("verified", true).maybeSingle<Expert>();
  return data;
});

export async function generateMetadata({ params }: PageProps<"/experts/[id]">): Promise<Metadata> {
  const e = await verifiedExpert((await params).id);
  return e ? { title: `${e.name}, ${KIND[e.kind].toLowerCase()} on Ascend`, description: `${e.headline}. Book a 30-minute video call on Ascend.` } : {};
}

export default async function PublicExpertPage({ params }: PageProps<"/experts/[id]">) {
  const e = await verifiedExpert((await params).id);
  if (!e) notFound();
  const first = e.name.split(" ")[0];
  return (
    <main className="mx-auto w-full max-w-md px-5 py-6">
      <Logo />
      <h1 className="sr-only">{e.name}</h1>
      <div className="mt-10"><ExpertSummary e={e} /></div>
      {e.bio && <p className="mt-5 whitespace-pre-line text-[15px] leading-relaxed">{e.bio}</p>}
      <section className="mt-8 rounded-3xl bg-mist p-5">
        <h2 className="text-lg">Talk to {first}</h2>
        <p className="mt-1 text-sm text-ink-2">
          Start with a free AI meal plan built for your goal. Calls with {first} come with the Coach plan: 30-minute video calls at times that suit you both.
        </p>
        {/* ref credits the signup to this expert */}
        <ButtonLink href={`/start?ref=${e.id}`} size="lg" className="mt-4 w-full">Start free</ButtonLink>
        <p className="mt-2 text-center text-xs text-ink-3">7 days free with {first}&apos;s link. No card.</p>
      </section>
      {e.kind === "doctor" && <p className="mt-4 text-xs text-ink-2">Doctors on Ascend give general wellness advice in their licensed country. No diagnosis or prescriptions on calls.</p>}
    </main>
  );
}
