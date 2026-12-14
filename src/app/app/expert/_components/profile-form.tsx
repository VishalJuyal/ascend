"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { HALF_HOURS, WEEK } from "@/lib/experts";
import { saveExpertProfile } from "../actions";

type Day = (typeof WEEK)[number];
export type Hours = Record<Day, { from: string; to: string } | null>;
type Fields = { name: string; handle: string; headline: string; bio: string; languages: string; timezone: string; hours: Hours };

const DAY: Record<Day, string> = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday", sun: "Sunday" };
const ENDS = [...HALF_HOURS.slice(1), "24:00"];
const clock = (t: string) =>
  t === "24:00" ? "Midnight" : new Date(`2000-01-01T${t}:00Z`).toLocaleTimeString("en-US", { timeZone: "UTC", hour: "numeric", minute: "2-digit" });
const field = "mt-1.5 w-full rounded-xl border border-line bg-paper px-3.5 outline-none focus:border-ink";

export function ProfileForm({ initial, zones }: { initial: Fields; zones: string[] }) {
  const [f, setF] = useState(initial);
  const [note, setNote] = useState<{ error?: string; saved?: boolean }>({});
  const [pending, start] = useTransition();
  const set = (patch: Partial<Fields>) => { setF((f) => ({ ...f, ...patch })); setNote({}); };
  const setDay = (d: Day, h: Hours[Day]) => { setF((f) => ({ ...f, hours: { ...f.hours, [d]: h } })); setNote({}); };

  function save(e: FormEvent) {
    e.preventDefault();
    start(async () => {
      const r = await saveExpertProfile({
        ...f,
        languages: f.languages.split(",").map((s) => s.trim()).filter(Boolean),
        hours: Object.fromEntries(Object.entries(f.hours).filter(([, h]) => h)),
      });
      setNote(r.error ? { error: r.error } : { saved: true });
    });
  }

  return (
    <form onSubmit={save} className="space-y-4 rounded-3xl border border-line p-5">
      <h2 className="text-lg">About you</h2>
      <label className="block">
        <span className="text-sm font-medium text-ink-2">Name</span>
        <input value={f.name} onChange={(e) => set({ name: e.target.value })} maxLength={60} autoComplete="name" className={`${field} h-12`} />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-ink-2">Your short link (optional)</span>
        <span className={`${field} flex h-12 items-center focus-within:border-ink`}>
          <span className="text-ink-3">/c/</span>
          <input value={f.handle} onChange={(e) => set({ handle: e.target.value.toLowerCase() })} maxLength={30} placeholder="yourname"
            autoCapitalize="none" autoCorrect="off" spellCheck={false} className="min-w-0 flex-1 bg-transparent outline-none" />
        </span>
        <span className="mt-1 block text-xs text-ink-3">For your bio. People who join through it get 7 days free.</span>
      </label>
      <label className="block">
        <span className="text-sm font-medium text-ink-2">Headline</span>
        <input value={f.headline} onChange={(e) => set({ headline: e.target.value })} maxLength={80} placeholder="Strength coach for busy people" className={`${field} h-12`} />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-ink-2">Bio</span>
        <textarea value={f.bio} onChange={(e) => set({ bio: e.target.value })} rows={5} maxLength={1500}
          placeholder="Who you help, how you work, and what a call with you covers." className={`${field} py-3`} />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-ink-2">Languages you take calls in</span>
        <input value={f.languages} onChange={(e) => set({ languages: e.target.value })} placeholder="English, Hindi" className={`${field} h-12`} />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-ink-2">Your timezone</span>
        <select value={f.timezone} onChange={(e) => set({ timezone: e.target.value })} className={`${field} h-12`}>
          {zones.map((z) => <option key={z} value={z}>{z.replaceAll("_", " ")}</option>)}
        </select>
      </label>

      <fieldset className="pt-2">
        <legend className="text-lg">Weekly hours</legend>
        <p className="mt-1 text-sm text-ink-2">Members book 30-minute calls inside these hours, at least 2 hours ahead and up to 7 days out.</p>
        <ul className="mt-2 divide-y divide-line">
          {WEEK.map((d) => {
            const h = f.hours[d];
            return (
              <li key={d} className="flex min-h-14 flex-wrap items-center gap-x-3 gap-y-2 py-2">
                <label className="flex w-32 items-center gap-2.5 font-medium">
                  <input type="checkbox" checked={!!h} onChange={(e) => setDay(d, e.target.checked ? { from: "18:00", to: "20:00" } : null)} className="size-5 accent-ink" />
                  {DAY[d]}
                </label>
                {h ? (
                  <span className="flex items-center gap-2 text-sm">
                    <select aria-label={`${DAY[d]} from`} value={h.from} onChange={(e) => setDay(d, { ...h, from: e.target.value })} className="h-10 rounded-lg border border-line bg-paper px-2 tnum">
                      {HALF_HOURS.map((t) => <option key={t} value={t}>{clock(t)}</option>)}
                    </select>
                    to
                    <select aria-label={`${DAY[d]} to`} value={h.to} onChange={(e) => setDay(d, { ...h, to: e.target.value })} className="h-10 rounded-lg border border-line bg-paper px-2 tnum">
                      {ENDS.map((t) => <option key={t} value={t}>{clock(t)}</option>)}
                    </select>
                  </span>
                ) : (
                  <span className="text-sm text-ink-3">No calls</span>
                )}
              </li>
            );
          })}
        </ul>
      </fieldset>

      {note.error && <p role="alert" className="text-sm text-alert">{note.error}</p>}
      {note.saved && <p role="status" className="text-sm">Saved. Members see the changes now.</p>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? "Saving…" : "Save"}</Button>
    </form>
  );
}
