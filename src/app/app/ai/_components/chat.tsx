"use client";

import { ArrowUp } from "@phosphor-icons/react";
import { useEffect, useOptimistic, useState, useTransition } from "react";
import { Mark } from "@/components/ui";
import { ask } from "../actions";

export type Message = { id: number; role: "user" | "assistant"; content: string };

const STARTERS = ["Hi", "How am I doing this week?", "What should I eat before the gym?", "A quick high-protein snack?"];

// left / limit: messages in the last 24 hours (lib/chat imports server code, so the page passes the numbers).
export function Chat({ messages, name, left, limit }: { messages: Message[]; name: string | null; left: number; limit: number }) {
  // The question shows at once; the saved question and its answer take its place when the page refreshes.
  const [shown, addShown] = useOptimistic(messages, (list, content: string) => [...list, { id: 0, role: "user" as const, content }]);
  const [pending, startTransition] = useTransition();
  const [text, setText] = useState("");
  const [error, setError] = useState("");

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
          <p className="mx-auto mt-2 max-w-xs text-ink-2">Your fitness and diet consultant. I know your plan and what you&apos;ve eaten, so ask me anything.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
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
            <Mark size={24} busy /> Thinking…
          </div>
        )}
      </div>

      {/* Sticks above the tab bar while the chat scrolls under it. */}
      <div className="sticky bottom-[calc(4rem_+_env(safe-area-inset-bottom))] -mx-5 mt-auto bg-paper px-5 pb-3 pt-4">
        {error && <p role="alert" className="mb-2 text-sm text-alert">{error}</p>}
        <form onSubmit={(e) => { e.preventDefault(); send(text); }}
          className="flex items-end gap-2 rounded-[28px] border border-line bg-paper p-1.5 pl-5 transition focus-within:border-ink">
          <textarea aria-label="Message Ascend AI" rows={1} value={text} maxLength={1000} enterKeyHint="send"
            placeholder="Ask about food, training or progress"
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send(text);
              }
            }}
            className="max-h-36 min-h-11 flex-1 resize-none bg-transparent py-2.5 outline-none field-sizing-content placeholder:text-ink-3" />
          <button disabled={pending || !text.trim()} aria-label="Send"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-volt transition hover:bg-volt-deep active:scale-95 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
            <ArrowUp size={20} weight="bold" aria-hidden="true" />
          </button>
        </form>
        <p className="mt-1.5 text-center text-xs text-ink-3 tnum">
          {left ? `${left} of ${limit} messages left today` : `That's ${limit} messages today. Ascend AI is back tomorrow.`}
        </p>
      </div>
    </div>
  );
}
