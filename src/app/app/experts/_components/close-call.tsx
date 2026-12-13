"use client";

import { useTransition } from "react";
import { closeCall } from "../actions";

export function CloseCall({ id }: { id: string }) {
  const [pending, start] = useTransition();
  return (
    <div className="flex gap-3 text-sm">
      <button disabled={pending} onClick={() => start(() => closeCall(id, "done"))} className="font-semibold underline">Mark done</button>
      <button disabled={pending} onClick={() => start(() => closeCall(id, "no_show"))} className="text-ink-2">No-show</button>
    </div>
  );
}
