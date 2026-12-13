"use client";

import { useState } from "react";
import { Button } from "@/components/ui";

export function ShareLink({ url, text }: { url: string; text: string }) {
  const [note, setNote] = useState("");
  const copy = () => navigator.clipboard.writeText(url).then(() => setNote("Link copied."), () => setNote("Couldn't copy. Press and hold the link to copy it."));
  // The phone's share sheet (WhatsApp, Instagram…) where there is one; a copy everywhere else.
  const share = () => ("share" in navigator ? navigator.share({ text, url }).catch(() => {}) : copy());
  return (
    <div className="mt-4">
      <p className="select-all break-all rounded-2xl bg-mist px-4 py-3 text-sm">{url}</p>
      <div className="mt-3 flex gap-2">
        <Button className="flex-1" onClick={share}>Share my page</Button>
        <Button variant="ghost" onClick={copy}>Copy link</Button>
      </div>
      {note && <p role="status" className="mt-2 text-sm text-ink-2">{note}</p>}
    </div>
  );
}
