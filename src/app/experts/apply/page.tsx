import { GoogleLogo } from "@phosphor-icons/react/dist/ssr";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { continueWithGoogle } from "@/app/auth/actions";
import { OpenInBrowser } from "@/components/open-in-browser";
import { Button, ButtonLink, Logo } from "@/components/ui";
import { PAYOUT } from "@/lib/experts";
import { googleEmail } from "@/lib/profile";
import { isInAppBrowser } from "@/lib/site";
import { currentUser } from "@/lib/supabase/server";
import { ApplyForm } from "./apply-form";

export const metadata: Metadata = { title: "Become an expert", description: "Coaches, dietitians and doctors: get paid for every 30-minute call." };

const STEPS = ["Apply with your ID card and certificates (creators: your links). It takes 2 minutes.", "Our team checks them and calls you.", "Add your hours, share your page, and take calls."];

export default async function ApplyPage({ searchParams }: PageProps<"/experts/apply">) {
  const authError = (await searchParams).auth_error;
  const { supabase, user } = await currentUser();
  const signedIn = !!user && !user.is_anonymous;
  const [{ data: expert }, { data: last }] = signedIn
    ? await Promise.all([
        supabase.from("experts").select("id").eq("user_id", user.id).maybeSingle(),
        supabase.from("expert_applications").select("status, created_at").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      ])
    : [{ data: null }, { data: null }];
  // Guests keep their meal plan: Google is linked to the same account. `fresh` switches to the account that already has it.
  const google = (fresh: boolean) => continueWithGoogle.bind(null, "/experts/apply", fresh);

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
        Per completed call. New: your first 20 calls. Rising: 20+ calls, 4.3+ rating. Top: 100+ calls, 4.7+. Everyone also earns 20% of each
        referred member&apos;s first month. Fitness creators get a short link like /c/yourname, and their followers get 7 days free.
      </p>
      <ol className="mt-6 space-y-2">
        {STEPS.map((s, i) => (
          <li key={s} className="flex gap-3 text-[15px]">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-ink text-xs font-bold text-paper tnum">{i + 1}</span>
            {s}
          </li>
        ))}
      </ol>

      {expert ? (
        <div className="mt-8 rounded-3xl bg-volt/20 p-5">
          <h2 className="text-xl">You&apos;re an Ascend expert</h2>
          <p className="mt-1 text-sm">Your calls, earnings and page are in your expert app.</p>
          <ButtonLink href="/app/expert/calls" variant="ink" className="mt-4">Open my expert app</ButtonLink>
        </div>
      ) : last?.status === "new" ? (
        <div role="status" className="mt-8 rounded-3xl bg-mist p-5">
          <h2 className="text-xl">We&apos;ve got your application</h2>
          <p className="mt-1 text-sm text-ink-2">
            Sent {new Date(last.created_at).toLocaleDateString("en-US", { day: "numeric", month: "long" })}. Our team checks your documents and gets in touch
            within a few days. Once you&apos;re approved, this page opens your expert app.
          </p>
        </div>
      ) : signedIn ? (
        <ApplyForm name={user.user_metadata?.full_name ?? user.user_metadata?.name ?? ""} email={googleEmail(user) ?? user.email ?? ""} again={last?.status === "rejected"} />
      ) : (
        <div className="mt-8">
          {authError === "exists" ? (
            <div className="rounded-2xl bg-mist p-4 text-sm">
              <p>That Google account already has an Ascend account. Apply with it? The guest plan on this device stays behind.</p>
              <form action={google(true)} className="mt-3"><button className="font-semibold underline">Switch to that account</button></form>
            </div>
          ) : authError ? (
            <p role="alert" className="text-sm text-alert">Google sign-in didn&apos;t finish. Please try again.</p>
          ) : null}
          {isInAppBrowser((await headers()).get("user-agent")) ? (
            <OpenInBrowser then="apply with your Google account there" className="mt-4" />
          ) : (
            <>
              <form action={google(false)} className="mt-4">
                <Button size="lg" variant="ink" className="w-full"><GoogleLogo size={20} weight="bold" /> Continue with Google to apply</Button>
              </form>
              <p className="mt-2 text-center text-xs text-ink-3">Your Google account becomes your expert login.</p>
            </>
          )}
        </div>
      )}
    </main>
  );
}
