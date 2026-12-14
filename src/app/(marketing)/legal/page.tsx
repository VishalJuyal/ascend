import type { Metadata } from "next";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/landing/footer";
import { SiteHeader } from "@/components/landing/header";
import { container } from "@/components/landing/section";

export const metadata: Metadata = { title: "Privacy, terms and refunds" };

const EMAIL = "support@glimtalk.com";
const mail = <a href={`mailto:${EMAIL}`} className="font-semibold underline underline-offset-2">{EMAIL}</a>;

function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 border-t border-line pt-10">
      <h2 id={`${id}-title`} className="text-3xl">{title}</h2>
      <ul className="mt-5 list-disc space-y-3 pl-5 text-ink-2 marker:text-ink-3">{children}</ul>
    </section>
  );
}

export default function Legal() {
  return (
    <>
      <SiteHeader />
      <main className={`${container} max-w-3xl space-y-12 py-14 sm:py-20`}>
        <div>
          <h1 className="text-4xl sm:text-5xl">Privacy, terms and refunds</h1>
          <p className="mt-3 text-ink-2">Plain words, no small print. Last updated 13 December 2026.</p>
        </div>

        <Part id="privacy" title="Privacy">
          <li>
            We keep what you give us to build your plan: goal, sex, age, height, weight, activity, diet, allergies, time zone,
            meal times and workout days and time, plus the meals you tick off.
          </li>
          <li>If you link Google, we get your name, email and photo from Google. You can edit your name anytime.</li>
          <li>If you turn on reminders, we keep your browser&apos;s push address so we can send them.</li>
          <li>
            Once you save your plan with Google, we email you a weekly report on Sunday evening: your week in numbers and
            your grocery list. It goes through Resend, which gets your email address and the report. Every email has a
            link to stop them, and you can turn them off or on in Me.
          </li>
          <li>
            If you book an expert, we keep the booking and the rating you give. Your expert sees your first name, goal, diet,
            allergies, age and weight, so the call is about you.
          </li>
          <li>
            If you apply as an expert, we keep your details and documents privately so our team can verify you. They&apos;re
            deleted with your account.
          </li>
          <li>Payments go through Stripe. We never see your card number, only your plan and whether it&apos;s active.</li>
          <li>
            Our AI features use Groq, which doesn&apos;t keep what it&apos;s sent; Google Gemini&apos;s free plan, which may
            keep what it&apos;s sent and use it to improve Google&apos;s models, so it never gets your name; and OpenRouter.
            The chat goes to Groq first; meal plans and pictures go to Gemini first, moving on when one is busy. What they
            get is below.
          </li>
          <li>
            To write your dishes, we send your diet, allergies, goal and calorie and protein targets to an AI model. Never
            your name or email.
          </li>
          <li>The squat check runs on your phone. Your camera video, or a video you upload, never leaves it.</li>
          <li>
            The form check for other exercises counts your reps on your phone too. Up to 8 still frames from your video go to
            an AI model, which says what to fix. We keep the result (the exercise,
            score, what was measured and what to fix), the video and the pose your phone tracked, in private storage only
            you can open, so the check plays back again from Train on any phone. Deleting your account deletes them.
          </li>
          <li>
            Ascend AI, the chat, sends your messages and a short summary (your name, body numbers, goal, food rules,
            today&apos;s meals and workout, and the meals you ticked) to an AI model; Gemini gets it without your name. A menu
            photo you scan goes to an AI model too, to pick what to order; we don&apos;t keep the photo.
          </li>
          <li>
            Exercise videos are on YouTube. Their thumbnails load from YouTube, and the player loads from youtube-nocookie.com only
            when you tap play.
          </li>
          <li>We only use the cookies that keep you signed in. No ads, no tracking cookies, and we never sell your data.</li>
          <li>
            To make Ascend better, PostHog counts which pages are opened and what is tapped, without cookies: nothing is stored
            on your device, and it never gets your name or email.
          </li>
          <li>Delete everything anytime from Me, then Delete my account. It&apos;s gone right away.</li>
          <li>Questions: {mail}.</li>
        </Part>

        <Part id="terms" title="Terms">
          <li>Ascend is for people 18 and older.</li>
          <li>The free trial lasts 3 days, or 7 if you joined through a creator&apos;s or expert&apos;s link, and needs no card. After it, your plan, reminders and form checks need a paid plan.</li>
          <li>
            Plans renew each month until you cancel. Cancel anytime from Me, and you keep access until the end of the
            period you paid for.
          </li>
          <li>
            Expert calls last 30 minutes. Unused calls end with the month, and calls with Top-rated experts and doctors count
            as two.
          </li>
          <li>
            Experts are independent professionals. We check their ID and certificates before they go live. They give
            wellness advice, and doctors don&apos;t prescribe on Ascend.
          </li>
          <li>We can close accounts that abuse experts or the service.</li>
          <li>If these terms change in a big way, we&apos;ll tell you in the app first.</li>
        </Part>

        <Part id="refunds" title="Refunds">
          <li>Not happy? Ask for a full refund within 7 days of any payment, or 14 days if you live in the EU or UK.</li>
          <li>Write to {mail} from the email on your receipt. The money goes back to your card, usually within 5 to 10 days.</li>
        </Part>

        <Part id="health" title="Health disclaimer">
          <li>Ascend gives general wellness guidance. It isn&apos;t medical advice, diagnosis or treatment.</li>
          <li>Your calorie and protein targets come from standard formulas. They&apos;re estimates, and every body is different.</li>
          <li>
            See your doctor before you change how you eat or train if you&apos;re pregnant or breastfeeding, have diabetes,
            kidney disease, an eating disorder or any other condition, or take regular medication.
          </li>
          <li>
            Our code checks every ingredient against your allergies, but always read the labels on packaged food. With a
            severe allergy, check each recipe yourself.
          </li>
          <li>Stop exercising and get help if you feel pain, dizziness or shortness of breath.</li>
        </Part>
      </main>
      <SiteFooter />
    </>
  );
}
