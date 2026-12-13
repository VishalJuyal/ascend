"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { closeCall } from "../actions";

export function CloseCall({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const close = (outcome: "done" | "no_show") => start(async () => setError((await closeCall(id, outcome)).error ?? ""));
  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} onClick={() => close("done")}>{pending ? "Saving…" : "Mark done"}</Button>
        <Button variant="ghost" disabled={pending} onClick={() => close("no_show")}>They didn&apos;t join</Button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-alert">{error}</p>}
    </div>
  );
}
