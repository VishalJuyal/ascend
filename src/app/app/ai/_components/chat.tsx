"use client";

import { ArrowUp, Camera } from "@phosphor-icons/react";
import { useEffect, useOptimistic, useRef, useState, useSyncExternalStore, useTransition } from "react";
import { Mark } from "@/components/ui";
import { ask, scanMenu } from "../actions";

export type Message = { id: number; role: "user" | "assistant"; content: string };

// On a full page load the server's HTML shows before React wakes up, at the top of a long chat. This runs as soon as the
// chat is on screen (it streams in hidden, then moves into place), before the browser paints it, so it opens at the newest.
const TO_END = `(()=>{const s=document.currentScript,f=()=>s.isConnected&&(s.closest("[hidden]")?requestAnimationFrame(f):scrollTo(0,document.documentElement.scrollHeight));f()})()`;
const never = () => () => {};

const STARTERS = ["Hi", "How am I doing this week?", "What should I eat before the gym?", "A quick high-protein snack?"];
const MAX_PHOTO = 700_000; // characters of the data URL; scanMenu takes up to 750 kB

// A menu photo, small enough for a Server Action but sharp enough to read: vision models look at about 1,600 px anyway.
async function shrink(file: File) {
  const img = await createImageBitmap(file);
  try {
    for (const [side, quality] of [[1600, 0.7], [1200, 0.6], [900, 0.5]] as const) {
      const k = Math.min(1, side / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      const url = c.toDataURL("image/jpeg", quality);
      if (url.length <= MAX_PHOTO) return url;
    }
    return null;
  } finally {
    img.close();
  }
}

// left / limit: messages in the last 24 hours; menuNote: how a menu scan shows on their side (lib/chat imports server
// code, so the page passes these).
export function Chat({ messages, name, left, limit, menuNote }: { messages: Message[]; name: string | null; left: number; limit: number; menuNote: string }) {
  // The question shows at once; the saved question and its answer take its place when the page refreshes.
  const [shown, addShown] = useOptimistic(messages, (list, content: string) => [...list, { id: 0, role: "user" as const, content }]);
  const [pending, startTransition] = useTransition();
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const photo = useRef<HTMLInputElement>(null);
  // true in the server's HTML and while React takes it over, never after: the script is only in a full page load.
  const firstLoad = useSyncExternalStore(never, () => false, () => true);

  // Newest at the bottom, like any chat. A block body: Chrome's scrollTo now returns a promise, which React would call on cleanup.
  useEffect(() => {
    window.scrollTo({ top: document.documentElement.scrollHeight });
  }, [shown.length, pending, error]);

  function send(content: string) {
    content = content.trim();
    if (!content || pending) return;
    setError("");
    setText("");
    startTransition(async () => {
      addShown(content);
      const res = await ask(content).catch(() => ({ error: "Couldn't reach Ascend AI. Check your connection and try again." }));
      if (res?.error) {
        setError(res.error);
        setText(content);
      }
    });
  }

  function scan(file: File) {
    if (pending) return;
    setError("");
    startTransition(async () => {
      addShown(menuNote);
      const url = await shrink(file).catch(() => null);
      const res = url
        ? await scanMenu(url).catch(() => ({ error: "Couldn't reach Ascend AI. Check your connection and try again." }))
        : { error: "Couldn't open that photo. Try another one." };
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="flex min-h-[calc(100dvh-8.5rem)] flex-col">
      {shown.length ? (
        <header className="flex items-center gap-3">
          <Mark size={36} />
          <div>
            <h1 className="text-xl leading-tight">Ascend AI</h1>
            <p className="text-sm text-ink-2">Your fitness and diet consultant</p>
          </div>
        </header>
      ) : (
        <div className="my-auto animate-rise py-6 text-center">
          <div className="flex justify-center"><Mark size={56} /></div>
          <h1 className="mt-5 text-[28px] leading-tight">{name ? `Hi ${name}, I'm Ascend AI` : "Hi, I'm Ascend AI"}</h1>
          <p className="mx-auto mt-2 max-w-xs text-ink-2">Your fitness and diet consultant. I know your plan and what you&apos;ve eaten, so ask me anything. Eating out? Snap the menu and I&apos;ll pick what to order.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button type="button" onClick={() => photo.current?.click()} disabled={pending}
              className="inline-flex items-center gap-1.5 rounded-full bg-volt px-4 py-2 text-sm font-medium transition hover:bg-volt-deep active:scale-95 disabled:opacity-50">
              <Camera size={16} weight="bold" aria-hidden="true" /> Scan a menu
            </button>
            {STARTERS.map((s) => (
              <button key={s} type="button" onClick={() => send(s)} disabled={pending}
                className="rounded-full border border-line px-4 py-2 text-sm font-medium transition hover:border-ink active:scale-95 disabled:opacity-50">
                {s}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Index keys: the shown question and the saved one share a slot, so it doesn't rise in twice. */}
      <div role="log" aria-label="Chat with Ascend AI" className="mt-5 space-y-3">
        {shown.map((m, i) =>
          m.role === "user" ? (
            <p key={i} className="ml-auto w-fit max-w-[85%] animate-rise whitespace-pre-wrap break-words rounded-3xl rounded-br-lg bg-ink px-4 py-2.5 text-paper">
              {m.content}
            </p>
          ) : (
            <div key={i} className="flex max-w-[92%] animate-rise items-start gap-2">
              <span className="mt-1.5 shrink-0"><Mark size={24} /></span>
              <p className="whitespace-pre-wrap break-words rounded-3xl rounded-tl-lg bg-mist px-4 py-2.5">{m.content}</p>
            </div>
          ),
        )}
        {pending && (
          <div role="status" className="flex items-center gap-2 text-sm text-ink-3">
            <Mark size={24} busy /> {shown.at(-1)?.content === menuNote ? "Reading the menu…" : "Thinking…"}
          </div>
        )}
      </div>

      {/* Sticks above the tab bar while the chat scrolls under it. */}
      <div className="sticky bottom-[calc(4rem_+_env(safe-area-inset-bottom))] -mx-5 mt-auto bg-paper px-5 pb-3 pt-4">
        {error && <p role="alert" className="mb-2 text-sm text-alert">{error}</p>}
        <form onSubmit={(e) => { e.preventDefault(); send(text); }}
          className="flex items-end gap-1 rounded-[28px] border border-line bg-paper p-1.5 transition focus-within:border-ink">
          <input ref={photo} type="file" accept="image/*" hidden
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) scan(f); }} />
          <button type="button" onClick={() => photo.current?.click()} disabled={pending} aria-label="Scan a menu" title="Scan a menu"
            className="grid size-11 shrink-0 place-items-center rounded-full text-ink-2 transition hover:bg-mist active:scale-95 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
            <Camera size={22} aria-hidden="true" />
          </button>
          <textarea aria-label="Message Ascend AI" rows={1} value={text} maxLength={1000} enterKeyHint="send"
            placeholder="Ask about food, training or progress"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send(text);
              }
            }}
            className="max-h-36 min-h-11 flex-1 resize-none bg-transparent px-1 py-2.5 outline-none field-sizing-content placeholder:text-ink-3" />
          <button disabled={pending || !text.trim()} aria-label="Send"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-volt transition hover:bg-volt-deep active:scale-95 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
            <ArrowUp size={20} weight="bold" aria-hidden="true" />
          </button>
        </form>
        <p className="mt-1.5 text-center text-xs text-ink-3 tnum">
          {left ? `${left} of ${limit} messages left today` : `That's ${limit} messages today. Ascend AI is back tomorrow.`}
        </p>
      </div>
      {firstLoad && shown.length > 0 && <script dangerouslySetInnerHTML={{ __html: TO_END }} />}
    </div>
  );
}
