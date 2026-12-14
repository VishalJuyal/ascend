import type { Metadata } from "next";
import { Calculator } from "@/components/landing/calculator";
import { Cta } from "@/components/landing/cta";
import { Experts } from "@/components/landing/experts";
import { Faq } from "@/components/landing/faq";
import { Features } from "@/components/landing/features";
import { SiteFooter } from "@/components/landing/footer";
import { SiteHeader } from "@/components/landing/header";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { MotionFallback } from "@/components/landing/motion-fallback";
import { Pricing } from "@/components/landing/pricing";
import { ProgressExample } from "@/components/landing/progress-example";
import { Ticker } from "@/components/landing/ticker";
import { WhyItMatters } from "@/components/landing/why-it-matters";
import { Workouts } from "@/components/landing/workouts";

export const metadata: Metadata = { alternates: { canonical: "/" } };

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
        <Ticker />
        <Calculator />
        <HowItWorks />
        <Workouts />
        <Features />
        <ProgressExample />
        <WhyItMatters />
        <Pricing />
        <Experts />
        <Faq />
        <Cta />
      </main>
      <SiteFooter />
      <MotionFallback />
    </>
  );
}
