"use client";

import { Oops } from "@/components/oops";
import { Button } from "@/components/ui";

// A server error on any tab; the nav stays so people can move on.
export default function AppError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div role="alert" className="pt-6">
      <Oops code={500} title="This didn't load">
        <p className="mt-3 text-ink-2">Something went wrong on our side or with the connection.</p>
        <Button variant="ink" className="mt-6" onClick={retry}>Try again</Button>
      </Oops>
    </div>
  );
}
