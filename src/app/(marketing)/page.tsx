import type { Metadata } from "next";
import { Experts } from "@/components/landing/experts";
import { Faq } from "@/components/landing/faq";
import { Features } from "@/components/landing/features";
import { SiteFooter } from "@/components/landing/footer";
import { SiteHeader } from "@/components/landing/header";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { Pricing } from "@/components/landing/pricing";
import { WhyItMatters } from "@/components/landing/why-it-matters";

const title = "Ascend: know exactly what to eat today";
const description =
  "Tell us your goal and your body. Get a daily meal plan with recipes that fit your calories and protein, and a reminder an hour before each meal. 3 days free, no card.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: "Ascend", title, description },
};

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-paper"
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">
        <Hero />
        <HowItWorks />
        <Features />
        <WhyItMatters />
        <Pricing />
        <Experts />
        <Faq />
      </main>
      <SiteFooter />
    </>
  );
}
