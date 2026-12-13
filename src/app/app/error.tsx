"use client";

import { Button } from "@/components/ui";

// A server error on any tab; the nav stays so people can move on.
export default function AppError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="rounded-3xl border border-line p-6 text-center">
      <h1 className="text-xl">This didn&apos;t load</h1>
      <p className="mt-1 text-sm text-ink-2">Something went wrong on our side or with the connection.</p>
      <Button variant="ink" className="mt-5" onClick={retry}>Try again</Button>
    </div>
  );
}
