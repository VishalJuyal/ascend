"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui";
import { approveApplication, rejectApplication } from "../actions";

export function LeadActions({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const run = (ask: string, action: typeof approveApplication) => {
    if (confirm(ask)) start(async () => setError((await action(id)).error ?? ""));
  };
  return (
    <div className="mt-4">
      <div className="flex gap-2">
        <Button disabled={pending} onClick={() => run(`Approve ${name} as an Ascend expert?`, approveApplication)}>{pending ? "Saving…" : "Approve"}</Button>
        <Button variant="ghost" disabled={pending} onClick={() => run(`Reject ${name}'s application?`, rejectApplication)}>Reject</Button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-alert">{error}</p>}
    </div>
  );
}
