"use client";

import { ArrowCounterClockwise, CameraPlus, X } from "@phosphor-icons/react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition, type FormEvent } from "react";
import { Button, ButtonLink, btn, Mark } from "@/components/ui";
import { SERVINGS, totals } from "@/lib/food";
import type { Slot } from "@/lib/numbers";
import { shrink, thumbnail } from "@/lib/photo";
import { logFood, scanMeal, type MealResult } from "../actions";

const SLOT_LABEL: Record<Slot, string> = { breakfast: "breakfast", lunch: "lunch", snack: "snack", dinner: "dinner" };
const AMOUNT: Record<number, string> = { 0.5: "Half", 1: "All of it", 1.5: "1½ ×", 2: "2 ×" };
const OFFLINE = "Couldn't reach Ascend AI. Check your connection and try again.";

type Meal = { slot: Slot; name: string; kcal: number; ticked: boolean }; // today's plan, as it stands
type Props = { meals: Meal[]; pick: Slot | null; left: number; limit: number };

export function MealScan({ meals, pick, left, limit }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [photo, setPhoto] = useState<string | null>(null); // the shrunk photo, kept to check again with a hint
  const [scan, setScan] = useState<MealResult | null>(null);
  const [servings, setServings] = useState(1);
  const [dropped, setDropped] = useState<number[]>([]);
  const [hint, setHint] = useState("");
  const [ate, setAte] = useState(false); // "Yes": now pick which meal it was
  const [slot, setSlot] = useState<Slot | null>(pick);
  const [used, setUsed] = useState(0);
  const [error, setError] = useState("");
  const scansLeft = Math.max(0, left - used);

  useEffect(() => () => URL.revokeObjectURL(preview), [preview]);

  async function run(url: string, said?: string) {
    const res = await scanMeal(url, said).catch(() => ({ error: OFFLINE }));
    if ("error" in res) return setError(res.error);
    setUsed((n) => n + 1);
    setScan(res);
    setServings(1);
    setDropped([]);
    setAte(false);
  }

  function choose(f: File) {
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setScan(null);
    setHint("");
    setError("");
    start(async () => {
      const url = await shrink(f).catch(() => null);
      setPhoto(url);
      if (url) await run(url);
      else setError("Couldn't open that photo. Try another one.");
    });
  }

  function again(e: FormEvent) {
    e.preventDefault();
    if (!photo || !hint.trim() || pending) return;
    setError("");
    start(() => run(photo, hint.trim()));
  }

  function save(e: FormEvent) {
    e.preventDefault();
    if (!scan || !file || pending) return;
    setError("");
    setSaving(true);
    start(async () => {
      const res = await logFood({ id: scan.id, slot, servings, dropped }).catch(() => ({ error: OFFLINE }));
      if ("error" in res) {
        setSaving(false);
        return setError(res.error);
      }
      // The small photo goes straight to private storage; the meal counts even if it doesn't make it.
      const small = res.upload ? await thumbnail(file).catch(() => null) : null;
      if (res.upload && small) await fetch(res.upload, { method: "PUT", body: small, headers: { "content-type": "image/jpeg" } }).catch(() => {});
      router.push("/app/today");
    });
  }

  const t = scan ? totals(scan.items, servings, dropped) : null;
  const picker = (label: string) =>
    scansLeft > 0 ? (
      <label className={`${btn({ size: "lg", variant: scan ? "ghost" : "volt" })} mt-5 w-full cursor-pointer has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink`}>
        <CameraPlus size={22} weight="bold" aria-hidden="true" /> {label}
        <input type="file" accept="image/*" className="sr-only" disabled={pending}
          onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) choose(f); }} />
      </label>
    ) : (
      <p className="mt-5 rounded-2xl bg-mist px-4 py-3 text-sm">That&apos;s {limit} meal scans today. They&apos;re back tomorrow.</p>
    );

  return (
    <div className="stagger">
      <p className="text-sm text-ink-3"><Link href="/app/today" className="hover:text-ink">Today</Link> · Meal scan</p>
      <h1 className="mt-1 text-[30px] leading-tight">Snap your meal</h1>
      {!preview && (
        <p className="mt-2 text-[15px] text-ink-2">
          Ascend AI works out its calories and protein. If you ate it, it counts on Today, in place of a planned meal or as an extra.
        </p>
      )}

      {preview && (
        <Image src={preview} alt="Your meal" width={800} height={600} unoptimized className="mt-5 h-60 w-full rounded-3xl bg-mist object-cover" />
      )}

      {pending && (
        <p role="status" className="mt-5 flex items-center gap-2 text-sm text-ink-3">
          <Mark size={24} busy /> {saving ? "Adding it to today…" : "Reading your meal…"}
        </p>
      )}
      {error && <p role="alert" className="mt-4 text-sm text-alert">{error}</p>}

      {!scan && !pending && (
        <>
          {picker(preview ? "Try another photo" : "Take or choose a photo")}
          <p className="mt-3 text-center text-sm text-ink-3 tnum">
            From above, the whole plate in view, in good light{scansLeft > 0 ? ` · ${scansLeft} of ${limit} scans left today` : ""}
          </p>
        </>
      )}

      {scan && t && (
        <>
          <section aria-label="What Ascend AI sees" className="mt-5 animate-rise rounded-3xl bg-mist p-5">
            <h2 className="text-xl leading-snug">{scan.name}</h2>
            <p className="mt-3 flex items-baseline gap-1.5">
              <strong className="text-[40px] leading-none tnum">{t.kcal.toLocaleString("en-US")}</strong>
              <span className="text-ink-2">kcal</span>
            </p>
            <p className="mt-1.5 text-sm text-ink-2 tnum">{t.protein_g} g protein · {t.carbs_g} g carbs · {t.fat_g} g fat</p>

            <ul className="mt-4 divide-y divide-line border-y border-line">
              {scan.items.map((x, i) => {
                const off = dropped.includes(i);
                return (
                  <li key={i} className="flex items-center gap-3 py-2">
                    <div className={`min-w-0 flex-1 ${off ? "text-ink-3 line-through" : ""}`}>
                      <p className="font-medium leading-snug">{x.name}</p>
                      <p className="text-sm text-ink-2 tnum">{x.portion} · {Math.round(x.kcal * servings)} kcal</p>
                    </div>
                    <button type="button" disabled={pending} aria-pressed={off}
                      aria-label={off ? `Put ${x.name} back` : `Take out ${x.name}, it's not in my meal`}
                      onClick={() => setDropped(off ? dropped.filter((k) => k !== i) : [...dropped, i])}
                      className="grid size-11 shrink-0 place-items-center rounded-full text-ink-3 transition hover:bg-paper hover:text-ink">
                      {off ? <ArrowCounterClockwise size={18} aria-hidden="true" /> : <X size={18} aria-hidden="true" />}
                    </button>
                  </li>
                );
              })}
            </ul>

            <fieldset className="mt-4">
              <legend className="text-sm font-medium">How much did you eat?</legend>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {SERVINGS.map((n) => (
                  <button key={n} type="button" aria-pressed={servings === n} disabled={pending} onClick={() => setServings(n)}
                    className={`h-11 rounded-full text-sm font-semibold transition active:scale-95 ${servings === n ? "bg-ink text-paper" : "bg-paper hover:bg-line"}`}>
                    {AMOUNT[n]}
                  </button>
                ))}
              </div>
            </fieldset>
            <p className="mt-4 text-sm text-ink-2">
              {scan.note ? `${scan.note} ` : ""}Worked out from a photo, so it&apos;s a close estimate, not a weighed one.
            </p>
          </section>

          <details className="group mt-3 rounded-3xl border border-line px-4 py-3">
            <summary className="cursor-pointer list-none text-sm font-semibold [&::-webkit-details-marker]:hidden">Not quite right? Tell Ascend AI what it is</summary>
            <form onSubmit={again} className="mt-3">
              <input value={hint} onChange={(e) => setHint(e.target.value)} maxLength={200} aria-label="What's in your meal"
                placeholder="Like: 3 rotis with ghee and dal"
                className="h-11 w-full rounded-full border border-line bg-paper px-4 outline-none transition focus:border-ink" />
              <div className="mt-2 flex items-center justify-between gap-3">
                <span className="text-xs text-ink-3 tnum">Uses a scan · {scansLeft} left today</span>
                <Button type="submit" variant="ink" disabled={pending || !hint.trim() || !scansLeft}>Check again</Button>
              </div>
            </form>
          </details>

          {!ate ? (
            <div className="mt-6">
              <h2 className="text-xl">Did you eat this?</h2>
              <div className="mt-3 grid gap-3">
                <Button size="lg" onClick={() => setAte(true)} disabled={pending || dropped.length === scan.items.length}>Yes, add it to today</Button>
                <ButtonLink href="/app/today" variant="ghost" size="lg">No, just checking</ButtonLink>
              </div>
              {picker("Use another photo")}
            </div>
          ) : (
            <form onSubmit={save} className="mt-6">
              <fieldset disabled={pending}>
                <legend><h2 className="text-xl">Which meal was it?</h2></legend>
                <div className="mt-3 grid gap-2">
                  {meals.map((m) => (
                    <label key={m.slot} className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line p-3 transition has-checked:border-ink has-checked:bg-mist">
                      <input type="radio" name="slot" checked={slot === m.slot} onChange={() => setSlot(m.slot)} className="size-5 shrink-0 accent-ink" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium">Instead of {SLOT_LABEL[m.slot]}</span>
                        <span className="block text-sm text-ink-2 tnum">{m.name}, {m.kcal.toLocaleString("en-US")} kcal{m.ticked ? " · ticked" : ""}</span>
                      </span>
                    </label>
                  ))}
                  <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-line p-3 transition has-checked:border-ink has-checked:bg-mist">
                    <input type="radio" name="slot" checked={slot === null} onChange={() => setSlot(null)} className="size-5 shrink-0 accent-ink" />
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">As an extra</span>
                      <span className="block text-sm text-ink-2">On top of today&apos;s meals</span>
                    </span>
                  </label>
                </div>
              </fieldset>
              <Button type="submit" size="lg" className="mt-4 w-full" disabled={pending}>
                {saving ? "Adding…" : `Add ${t.kcal.toLocaleString("en-US")} kcal to today`}
              </Button>
              <button type="button" onClick={() => setAte(false)} disabled={pending} className="mt-3 w-full text-center text-sm font-semibold text-ink-2 hover:text-ink">
                Back
              </button>
            </form>
          )}
        </>
      )}
    </div>
  );
}
