"use client";

import { BellRinging, BellSlash } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { deletePush, savePush, sendTestPush } from "@/app/app/reminders";
import { Button } from "@/components/ui";

type State = "loading" | "unsupported" | "iphone" | "blocked" | "off" | "on";

const key = () => Uint8Array.from(atob(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

// Members get meal and workout reminders; experts get pinged about bookings. One push subscription serves both.
const COPY = {
  meals: {
    title: { on: "Reminders are on", off: "Get a nudge before meals and workouts" },
    on: "One hour before each meal, with what to make, and 30 minutes before each workout.",
    off: "One hour before each meal, so you can start prepping, and 30 minutes before each workout.",
    button: "Turn on reminders",
  },
  calls: {
    title: { on: "Notifications are on", off: "Know the moment someone books you" },
    on: "A ping when a call is booked or cancelled, and 1 hour before each call.",
    off: "Get a ping when a call is booked or cancelled, and 1 hour before each call.",
    button: "Turn on notifications",
  },
};

export function Reminders({ kind = "meals" }: { kind?: keyof typeof COPY }) {
  const copy = COPY[kind];
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  useEffect(() => {
    (async () => {
      // Safari on iPhone only sends notifications from an app added to the Home Screen (iOS 16.4+), so it says how.
      // Apps' own browsers (Instagram and the like) can't send any: no card there.
      if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) {
        const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) && /Safari/.test(navigator.userAgent) && !/CriOS|FxiOS|Instagram|FBAV/.test(navigator.userAgent);
        return setState(iphone ? "iphone" : "unsupported");
      }
      if (Notification.permission === "denied") return setState("blocked");
      const reg = await navigator.serviceWorker.register("/sw.js");
      setState((await reg.pushManager.getSubscription()) ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, []);

  async function turnOn() {
    setBusy(true);
    setNote("");
    try {
      if ((await Notification.requestPermission()) !== "granted") return setState("blocked");
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key() });
      await savePush(sub.toJSON());
      setState("on");
    } catch {
      setNote("Couldn't turn them on. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function turnOff() {
    setBusy(true);
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (sub) await Promise.all([deletePush(sub.endpoint), sub.unsubscribe()]);
    setState("off");
    setBusy(false);
  }

  async function test() {
    setBusy(true);
    setNote((await sendTestPush(kind)) ? "Sent. It should pop up in a few seconds." : "Couldn't reach this device. Try turning notifications off and on.");
    setBusy(false);
  }

  if (state === "loading") return <div className="skeleton h-28" />;
  if (state === "unsupported") return null;
  return (
    <section className="rounded-3xl border border-line p-5" aria-live="polite">
      <div className="flex items-start gap-3">
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${state === "on" ? "bg-volt" : "bg-mist"}`}>
          {state === "blocked" ? <BellSlash size={22} /> : <BellRinging size={22} weight={state === "on" ? "fill" : "regular"} />}
        </span>
        <div className="flex-1">
          <h2 className="text-base [font-stretch:100%]">{state === "on" ? copy.title.on : copy.title.off}</h2>
          <p className="mt-0.5 text-sm text-ink-2">
            {{
              on: copy.on,
              off: copy.off,
              blocked: "Notifications are blocked. Allow them for this site in your browser settings, then reload.",
              iphone: "On iPhone, tap Share, then Add to Home Screen. Open Ascend from your Home Screen and turn them on there.",
            }[state]}
          </p>
        </div>
      </div>
      {(state === "off" || state === "on") && (
        <div className="mt-4 flex flex-wrap items-center gap-3">
          {state === "off" ? (
            <Button onClick={turnOn} disabled={busy}>{busy ? "Turning on…" : copy.button}</Button>
          ) : (
            <>
              <Button variant="ghost" onClick={test} disabled={busy}>Send a test</Button>
              <button onClick={turnOff} disabled={busy} className="text-sm text-ink-2 hover:text-ink">Turn off</button>
            </>
          )}
        </div>
      )}
      {note && <p className="mt-3 text-sm text-ink-2">{note}</p>}
    </section>
  );
}
