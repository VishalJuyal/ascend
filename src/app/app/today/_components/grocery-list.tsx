"use client";

import { Check, ShareNetwork } from "@phosphor-icons/react";
import { useMemo, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui";
import type { GroceryLine } from "@/lib/groceries";

const TICKED = "groceries-ticked";
const subscribe = (cb: () => void) => {
  addEventListener("storage", cb);
  addEventListener(TICKED, cb);
  return () => {
    removeEventListener("storage", cb);
    removeEventListener(TICKED, cb);
  };
};

// Ticks stay on this phone (storageKey: this plan and week), so the list survives closing the app mid-shop.
export function GroceryList({ buy, check, title, storageKey }: { buy: GroceryLine[]; check: GroceryLine[]; title: string; storageKey: string }) {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(storageKey) ?? "[]", () => "[]");
  const got = useMemo<string[]>(() => {
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }, [raw]);
  const [shared, setShared] = useState(false);
  const tick = (item: string) => {
    localStorage.setItem(storageKey, JSON.stringify(got.includes(item) ? got.filter((x) => x !== item) : [...got, item]));
    dispatchEvent(new Event(TICKED));
  };
  const share = async () => {
    const lines = (ls: GroceryLine[]) => ls.map((l) => `- ${l.item}${l.amount && `: ${l.amount}`}`).join("\n");
    const text = [title, ...aisles.map(([aisle, ls]) => `${aisle}:\n${lines(ls)}`), ...(check.length ? [`Check you have:\n${lines(check)}`] : [])].join("\n\n");
    try {
      if (navigator.share) await navigator.share({ title, text });
      else {
        await navigator.clipboard.writeText(text);
        setShared(true);
      }
    } catch {} // closed the share sheet
  };
  const left = buy.filter((l) => !got.includes(l.item)).length;
  // buy comes in aisle order
  const aisles: [string, GroceryLine[]][] = [];
  for (const l of buy) {
    const last = aisles.at(-1);
    if (last?.[0] === l.aisle) last[1].push(l);
    else aisles.push([l.aisle, [l]]);
  }

  const list = (ls: GroceryLine[]) => (
    <ul className="mt-3 divide-y divide-line rounded-3xl border border-line">
      {ls.map((l) => {
        const on = got.includes(l.item);
        return (
          <li key={l.item}>
            <label className="flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2.5 transition active:bg-mist">
              <input type="checkbox" checked={on} onChange={() => tick(l.item)} className="peer sr-only" />
              <span aria-hidden="true" className={`grid size-6 shrink-0 place-items-center rounded-full border-2 transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink ${on ? "border-volt bg-volt" : "border-line"}`}>
                {on && <Check size={14} weight="bold" />}
              </span>
              <span className={`flex-1 ${on ? "text-ink-3 line-through" : ""}`}>{l.item}</span>
              <span className={`text-sm tnum ${on ? "text-ink-3" : "text-ink-2"}`}>{l.amount}</span>
            </label>
          </li>
        );
      })}
    </ul>
  );

  return (
    <>
      <div className="mt-5 flex items-center justify-between gap-3">
        <p className="text-sm text-ink-2 tnum" aria-live="polite">{left ? `${left} of ${buy.length} left to buy` : "Got everything"}</p>
        <Button variant="ghost" onClick={share}>
          <ShareNetwork size={18} weight="bold" aria-hidden="true" /> {shared ? "Copied" : "Share list"}
        </Button>
      </div>
      {aisles.map(([aisle, ls], i) => (
        <section key={aisle} aria-labelledby={`aisle-${i}`} className={i ? "mt-7" : "mt-4"}>
          <h2 id={`aisle-${i}`} className="text-lg">{aisle}</h2>
          {list(ls)}
        </section>
      ))}
      {check.length > 0 && (
        <section aria-labelledby="check-title" className="mt-10">
          <h2 id="check-title" className="text-lg">Check you have</h2>
          <p className="mt-1 text-sm text-ink-2">Small amounts: spices, salt and the like.</p>
          {list(check)}
        </section>
      )}
    </>
  );
}
