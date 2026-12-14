"use client";

import { Oops } from "@/components/oops";
import { Button, ButtonLink, Logo } from "@/components/ui";

// A server error on a public page (home, sign-up, plan and creator pages). The app's tabs have their own.
export default function PublicError({ error, retry }: { error: unknown; retry: () => void }) {
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;
  return (
    <>
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-5 sm:px-8"><Logo /></header>
      <main id="main" role="alert" className="mx-auto flex w-full max-w-6xl flex-1 flex-col items-center px-5 py-16 sm:py-24">
        <Oops code={500} title="That rep didn't count">
          <p className="mt-4 max-w-md text-lg text-pretty text-ink-2">
            Something broke on our side or with the connection. Try again. If it keeps happening, email{" "}
            <a href="mailto:support@glimtalk.com" className="font-semibold text-ink underline underline-offset-4">support@glimtalk.com</a>.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" onClick={retry}>Try again</Button>
            <ButtonLink href="/" size="lg" variant="ghost">Back to home</ButtonLink>
          </div>
          {digest && <p className="mt-6 text-xs text-ink-3">Error code {digest}</p>}
        </Oops>
      </main>
    </>
  );
}
