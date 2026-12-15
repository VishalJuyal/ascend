"use client";

import { ArrowLeft, Barbell, Check, CircleNotch, Fire, GoogleLogo, Lightning } from "@phosphor-icons/react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useTransition, type ReactNode } from "react";
import { CountUp } from "@/components/count-up";
import { OpenInBrowser } from "@/components/open-in-browser";
import { Segmented } from "@/components/segmented";
import { Button, Mark } from "@/components/ui";
import { FACTS } from "@/lib/facts";
import { ALLERGIES, AVOIDS, DIETS, type Allergy, type Diet } from "@/lib/food-rules";
import { bmi, bmiBand, cmFromFtIn, kgFromLb, targets, underweight, type Activity, type Goal, type Sex } from "@/lib/numbers";
import { WORKOUT_DAYS, type Place } from "@/lib/workouts";
import { continueWithGoogle } from "@/app/auth/actions";
import { startPlan } from "./actions";
import { whoosh } from "./whoosh";

const GOALS = [
  { id: "lose", title: "Lose fat", line: "Drop fat, keep your muscle", Icon: Fire },
  { id: "lean", title: "Get lean", line: "Tone up and see definition", Icon: Lightning },
  { id: "gain", title: "Build muscle", line: "Get bigger and stronger", Icon: Barbell },
] as const;
const DIET_LABEL: Record<Diet, string> = { nonveg: "Everything", egg: "Veg + eggs", veg: "Vegetarian", vegan: "Vegan" };
const ALLERGY_LABEL: Record<Allergy, string> = {
  peanut: "Peanuts", tree_nut: "Tree nuts", dairy: "Dairy", egg: "Eggs", gluten: "Gluten", soy: "Soy", fish: "Fish",
  shellfish: "Shellfish", sesame: "Sesame", beef: "Beef", pork: "Pork", alcohol: "Alcohol", root_veg: "Onion, garlic, roots",
};
const HEALTH = ["Pregnant or breastfeeding", "Diabetes", "Regular medication"] as const;
const ACTIVITY = [
  { id: "low", label: "Mostly sitting" },
  { id: "moderate", label: "On my feet" },
  { id: "high", label: "Very active" },
] as const;
const BUILD_STEPS = ["Your numbers", "Breakfasts", "Lunches", "Snacks", "Dinners", "Allergy check", "30-day schedule"];

const num = (s: string) => (s.trim() === "" ? NaN : Number(s.replace(",", ".")));
const within = (n: number, lo: number, hi: number) => n >= lo && n <= hi;

export type Initial = {
  goal: Goal; sex: Sex; age: number; heightCm: number; weightKg: number; activity: Activity; diet: Diet; allergies: Allergy[];
  workoutDays: number; workoutPlace: Place;
};

type Props = {
  defaultUnits: "metric" | "us"; initial?: Initial; edit?: boolean; signedIn?: boolean;
  name?: string; email?: string; photo?: string; authError?: boolean; refId?: string; partner?: string; inApp?: boolean;
};

// Step 0 is sign-up (Google fills the form), then 1 = goal and body, 2 = food. Editing skips sign-up.
export function Onboarding({ defaultUnits, initial, edit, signedIn, name, email, photo, authError, refId, partner, inApp }: Props) {
  const freeDays = partner ? 7 : 3; // creditExpert gives 7 through a creator's or expert's link
  const [step, setStep] = useState<0 | 1 | 2>(edit ? 1 : 0);
  const [back, setBack] = useState(false);
  const [fullName, setFullName] = useState(name ?? "");
  const firstName = fullName.trim().split(" ")[0];
  const shown = edit ? step : step + 1;
  const total = edit ? 2 : 3;
  const [goal, setGoal] = useState<Goal | null>(initial?.goal ?? null);
  const [sex, setSex] = useState<Sex | null>(initial?.sex ?? null);
  const [units, setUnits] = useState(defaultUnits);
  const [age, setAge] = useState(initial ? String(initial.age) : "");
  const [cm, setCm] = useState(initial ? String(initial.heightCm) : "");
  const [ft, setFt] = useState(initial ? ftIn(initial.heightCm)[0] : "");
  const [inch, setInch] = useState(initial ? ftIn(initial.heightCm)[1] : "");
  const [kg, setKg] = useState(initial ? String(initial.weightKg) : "");
  const [lb, setLb] = useState(initial ? lbOf(initial.weightKg) : "");
  const [activity, setActivity] = useState<Activity>(initial?.activity ?? "moderate");
  const [health, setHealth] = useState<string[]>([]);
  const pregnant = health.includes(HEALTH[0]);
  const [diet, setDiet] = useState<Diet>(initial?.diet ?? "nonveg");
  const [allergies, setAllergies] = useState<Allergy[]>(initial?.allergies ?? []);
  const [workoutDays, setWorkoutDays] = useState(initial?.workoutDays ?? 5);
  const [workoutPlace, setWorkoutPlace] = useState<Place | null>(initial?.workoutPlace ?? null); // asked, never assumed
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const ageN = num(age);
  const heightCm = units === "metric" ? num(cm) : cmFromFtIn(num(ft), num(inch || "0"));
  const weightKg = units === "metric" ? num(kg) : kgFromLb(num(lb));
  const ok = {
    age: Number.isInteger(ageN) && within(ageN, 18, 100),
    height: within(heightCm, 120, 230) && (units === "metric" || num(inch || "0") < 12),
    weight: within(weightKg, 35, 250),
  };
  // Switching units carries over what's typed, so nobody has to enter it again. A field that already says the same
  // (within rounding) stays as it is, so going back and forth doesn't turn 176 cm into 175.
  function switchUnits(next: typeof units) {
    if (next === units) return;
    const far = (a: number, b: number, by: number) => !(Math.abs(a - b) <= by); // an empty field is far
    if (ok.height && next === "us" && far(cmFromFtIn(num(ft), num(inch || "0")), heightCm, 1.27)) {
      const [f, i] = ftIn(heightCm);
      setFt(f);
      setInch(i);
    }
    if (ok.height && next === "metric" && far(num(cm), heightCm, 1.27)) setCm(String(Math.round(heightCm)));
    if (ok.weight && next === "us" && far(kgFromLb(num(lb)), weightKg, 0.23)) setLb(lbOf(weightKg));
    if (ok.weight && next === "metric" && far(num(kg), weightKg, 0.23)) setKg(String(weightKg));
    setUnits(next);
  }
  const bodyReady = sex && ok.age && ok.height && ok.weight;
  const body = bodyReady ? { sex, age: ageN, heightCm, weightKg, activity } : null;
  // Underweight: no calorie cut, so Build muscle is the only goal on offer (the server checks it too).
  const under = !!body && underweight(heightCm, weightKg);
  const t = body && goal && !(under && goal !== "gain") ? targets(body, goal) : null;
  const b = body ? bmi(heightCm, weightKg) : null;

  // Each step slides in from the side it comes from, with a whoosh.
  function go(next: 0 | 1 | 2) {
    setBack(next < step);
    setStep(next);
    whoosh(next > step);
  }

  function submit() {
    whoosh();
    setError("");
    startTransition(async () => {
      const res = await startPlan({
        name: fullName, goal, sex, age: ageN, heightCm, weightKg, activity, diet, allergies, workoutDays, workoutPlace,
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      }, refId);
      if (res?.error) setError(res.error);
    });
  }

  if (pending) return <Building kcal={t?.kcal} protein={t?.protein} title={edit ? "Rebuilding your plan" : "Building your month of meals"} />;

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-32 pt-4">
      <header className="flex items-center gap-3">
        {shown === 1 ? (
          <Link href={edit ? "/app/me" : "/"} aria-label={edit ? "Back" : "Back to home"} className="grid size-10 place-items-center rounded-full hover:bg-mist">
            <Mark size={26} />
          </Link>
        ) : (
          <button onClick={() => go(step === 2 ? 1 : 0)} aria-label="Back" className="grid size-10 place-items-center rounded-full hover:bg-mist">
            <ArrowLeft size={22} />
          </button>
        )}
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-mist" aria-hidden="true">
          <div className="h-full rounded-full bg-volt transition-all duration-500" style={{ width: `${(shown / total) * 100}%` }} />
        </div>
        <span className="text-sm text-ink-3 tnum">{shown}/{total}</span>
      </header>

      <div key={step} className={back ? "step-back" : "step-next"}>
        {partner && step === 0 && <p className="mt-6 rounded-2xl bg-volt/30 px-4 py-3 text-sm font-semibold">{partner}&apos;s link: 7 days free instead of 3</p>}
        {step === 0 ? (
          signedIn ? (
            <>
              <h1 className="mt-8 text-[32px] leading-tight">Your account</h1>
              <p className="mt-2 text-ink-2">Google filled this in. Change anything you like.</p>
              <div className="mt-6 flex items-center gap-3 rounded-2xl bg-mist p-4">
                {photo && <Image src={photo} alt="" width={44} height={44} className="rounded-full" />}
                <div className="min-w-0 text-sm">
                  <p className="text-ink-2">Signed in with Google</p>
                  <p className="truncate font-semibold">{email}</p>
                </div>
              </div>
              <label className="mt-5 block">
                <span className="text-sm font-medium text-ink-2">Name</span>
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} autoComplete="name" maxLength={60}
                  className="mt-1.5 block h-12 w-full rounded-xl border border-line bg-transparent px-3.5 text-lg outline-none transition focus:border-ink" />
              </label>
              <Footer>
                <Button size="lg" className="w-full" onClick={() => go(1)}>Next: your goal</Button>
              </Footer>
            </>
          ) : (
            <>
              <h1 className="mt-8 text-[32px] leading-tight">Your plan in one minute</h1>
              <p className="mt-2 text-ink-2">A month of meals and workouts built for your body and goal.</p>
              {authError && <p role="alert" className="mt-4 text-sm text-alert">Google sign-in didn&apos;t finish. Please try again.</p>}
              {/* Starting is one tap; Google is the second option, for people who want the plan on every device now. */}
              <Button size="lg" className="mt-8 w-full" onClick={() => go(1)}>Start free, no account needed</Button>
              <p className="mt-2 text-center text-xs text-ink-3">{freeDays} days free, no card. Save it with Google whenever you like.</p>
              <div className="my-7 flex items-center gap-3 text-sm text-ink-3">
                <span className="h-px flex-1 bg-line" />or<span className="h-px flex-1 bg-line" />
              </div>
              {inApp ? (
                <OpenInBrowser then="sign in with Google there" />
              ) : (
                <>
                  <form action={continueWithGoogle.bind(null, refId ? `/start?ref=${refId}` : "/start", false)}>
                    <Button size="lg" variant="ink" className="w-full"><GoogleLogo size={20} weight="bold" /> Continue with Google</Button>
                  </form>
                  <p className="mt-2 text-center text-xs text-ink-3">Fills in your name, email and photo. Already have an account? This signs you in.</p>
                </>
              )}
            </>
          )
        ) : step === 1 ? (
          <>
            <h1 className="mt-8 text-[32px] leading-tight">
              {edit ? "Update your details" : firstName ? `Hi ${firstName}, what's your goal?` : "What's your goal?"}
            </h1>
            <p className="mt-2 text-ink-2">Every meal gets built around it.</p>

            <fieldset className="mt-6 space-y-3">
              <legend className="sr-only">Goal</legend>
              {GOALS.map(({ id, title, line, Icon }) => (
                <label key={id} className="group block cursor-pointer has-disabled:cursor-not-allowed has-disabled:opacity-40">
                  <input type="radio" name="goal" checked={goal === id} disabled={under && id !== "gain"} onChange={() => setGoal(id)} className="sr-only" />
                  <span className="flex items-center gap-4 rounded-2xl border-2 border-line p-4 transition group-has-checked:border-ink group-has-focus-visible:outline-2 group-has-focus-visible:outline-offset-2 group-has-focus-visible:outline-ink active:scale-[0.99]">
                    <span className="grid size-11 place-items-center rounded-xl bg-mist transition group-has-checked:bg-volt">
                      <Icon size={24} weight={goal === id ? "fill" : "regular"} />
                    </span>
                    <span className="flex-1">
                      <span className="block font-semibold">{title}</span>
                      <span className="block text-sm text-ink-2">{line}</span>
                    </span>
                    <span className="grid size-6 place-items-center rounded-full border-2 border-line transition group-has-checked:border-ink group-has-checked:bg-ink">
                      <Check size={14} weight="bold" className="text-paper opacity-0 group-has-checked:opacity-100" />
                    </span>
                  </span>
                </label>
              ))}
            </fieldset>

            <h2 className="mt-10 text-xl">About you</h2>
            <div className="mt-4 space-y-4">
              <Segmented legend="Sex (for the calorie maths)" name="sex" value={sex} onChange={setSex}
                options={[{ id: "male", label: "Male" }, { id: "female", label: "Female" }]} />
              <div className="grid grid-cols-2 gap-3">
                <NumField label="Age" unit="years" value={age} onChange={setAge} bad={age !== "" && !ok.age} hint="18 to 100" />
                <Segmented legend="Units" name="units" value={units} onChange={switchUnits}
                  options={[{ id: "metric", label: "cm·kg" }, { id: "us", label: "ft·lb" }]} />
              </div>
              {units === "metric" ? (
                <div className="grid grid-cols-2 gap-3">
                  <NumField label="Height" unit="cm" value={cm} onChange={setCm} bad={cm !== "" && !ok.height} hint="120 to 230 cm" />
                  <NumField label="Weight" unit="kg" value={kg} onChange={setKg} bad={kg !== "" && !ok.weight} hint="35 to 250 kg" />
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  <NumField label="Height" unit="ft" value={ft} onChange={setFt} bad={ft !== "" && !ok.height} hint="4 to 7 ft" />
                  <NumField label={<><span aria-hidden="true">&nbsp;</span><span className="sr-only">Height, inches</span></>} unit="in" value={inch} onChange={setInch} bad={num(inch || "0") >= 12} hint="0 to 11 in" />
                  <NumField label="Weight" unit="lb" value={lb} onChange={setLb} bad={lb !== "" && !ok.weight} hint="77 to 550 lb" />
                </div>
              )}
              <Segmented legend="How active is your day?" name="activity" value={activity} onChange={setActivity} options={ACTIVITY} />
            </div>

            {under && (
              <p role="note" className="mt-6 rounded-2xl bg-mist px-4 py-3 text-sm text-ink-2">
                Your BMI is {b}, under the healthy range, so we won&apos;t plan a calorie cut. <strong className="text-ink">Build muscle</strong> is
                the healthy goal for you: enough food to get stronger.
              </p>
            )}
            {t && b && (
              <section aria-live="polite" className="mt-6 rounded-3xl bg-ink p-5 text-paper">
                <p className="text-sm text-paper/60">Your daily target</p>
                <p className="mt-1 flex items-baseline gap-2">
                  <span className="text-5xl font-extrabold tracking-tight text-volt tnum [font-stretch:112.5%]">
                    <CountUp value={t.kcal} />
                  </span>
                  <span className="text-paper/80">kcal</span>
                </p>
                <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-paper/10 pt-4 text-sm">
                  <Stat label="Protein" value={<><CountUp value={t.protein} /> g</>} />
                  <Stat label="BMI" value={<CountUp value={b} decimals={1} />} sub={bmiBand(b)} />
                  <Stat label="Maintenance" value={<CountUp value={t.maintain} />} sub="kcal" />
                </dl>
                {t.floored && <p className="mt-3 text-xs text-paper/60">We kept you at a safe minimum. Faster isn&apos;t better here.</p>}
              </section>
            )}

            <Footer>
              {t && (
                <p className="mb-2 text-center text-sm text-ink-2 tnum">
                  Your target: <strong className="text-ink">{t.kcal.toLocaleString("en-US")} kcal</strong> and <strong className="text-ink">{t.protein} g protein</strong> a day
                </p>
              )}
              <Button size="lg" className="w-full" disabled={!t} onClick={() => go(2)}>
                {t ? "Next: your food" : under && goal ? "Pick Build muscle" : goal ? "Add your details" : "Pick a goal"}
              </Button>
            </Footer>
          </>
        ) : (
          <>
            <h1 className="mt-8 text-[32px] leading-tight">What do you eat?</h1>
            <p className="mt-2 text-ink-2">So the plan is food you&apos;ll actually cook.</p>

            <Group legend="Diet">
              {DIETS.map((d) => (
                <Chip key={d} type="radio" name="diet" checked={diet === d} onChange={() => setDiet(d)}>{DIET_LABEL[d]}</Chip>
              ))}
            </Group>

            <Group legend="Allergies" note="Every dish is checked by code before you see it, not just by the AI.">
              {ALLERGIES.map((a) => (
                <Chip key={a} type="checkbox" name="allergies" checked={allergies.includes(a)}
                  onChange={() => setAllergies((xs) => (xs.includes(a) ? xs.filter((x) => x !== a) : [...xs, a]))}>
                  {ALLERGY_LABEL[a]}
                </Chip>
              ))}
            </Group>

            <Group legend="Also avoid" note="Halal: pick pork and alcohol. Jain: Vegetarian, plus onion, garlic and roots.">
              {AVOIDS.map((a) => (
                <Chip key={a} type="checkbox" name="avoid" checked={allergies.includes(a)}
                  onChange={() => setAllergies((xs) => (xs.includes(a) ? xs.filter((x) => x !== a) : [...xs, a]))}>
                  {ALLERGY_LABEL[a]}
                </Chip>
              ))}
            </Group>

            <Group legend="Your health" note="Optional. Nothing here is saved.">
              {HEALTH.map((h) => (
                <Chip key={h} type="checkbox" name="health" checked={health.includes(h)}
                  onChange={() => setHealth((xs) => (xs.includes(h) ? xs.filter((x) => x !== h) : [...xs, h]))}>
                  {h}
                </Chip>
              ))}
            </Group>
            {pregnant ? (
              <p role="note" className="mt-4 rounded-2xl bg-volt/30 px-4 py-3 text-sm">
                Ascend&apos;s plans aren&apos;t made for pregnancy or breastfeeding, so we won&apos;t build one. Your needs change week by week:
                a doctor or dietitian can plan them with you.
              </p>
            ) : health.length > 0 && (
              <p role="note" className="mt-4 rounded-2xl bg-mist px-4 py-3 text-sm text-ink-2">
                Please check this plan with your doctor before you change how you eat. Ascend gives general guidance, not medical advice.
              </p>
            )}

            <div className="mt-7">
              <Segmented legend="Where do you work out?" name="workoutPlace" value={workoutPlace} onChange={setWorkoutPlace}
                options={[{ id: "gym", label: "At the gym" }, { id: "home", label: "At home" }]} />
              {workoutPlace === "home" && <p className="mt-2 text-sm text-ink-3">No equipment needed: your body and a few things at home, like a chair and a towel.</p>}
            </div>
            <div className="mt-7">
              <Segmented legend="Workouts a week" name="workoutDays" value={String(workoutDays)} onChange={(v) => setWorkoutDays(Number(v))}
                options={WORKOUT_DAYS.map((d) => ({ id: String(d), label: String(d) }))} />
            </div>

            {t && (
              <p className="mt-6 rounded-2xl bg-mist px-4 py-3 text-sm text-ink-2">
                Target: <strong className="text-ink tnum"><CountUp value={t.kcal} /> kcal</strong> and{" "}
                <strong className="text-ink tnum"><CountUp value={t.protein} /> g protein</strong> a day.
              </p>
            )}

            <Footer>
              {error && <p role="alert" className="mb-3 text-center text-sm text-alert">{error}</p>}
              <Button size="lg" className="w-full" disabled={!t || !workoutPlace || pregnant} onClick={submit}>
                {pregnant ? "Not for pregnancy, sorry" : !workoutPlace ? "Pick gym or home" : edit ? "Save and rebuild my plan" : "Build my plan"}
              </Button>
              <p className="mt-2 text-center text-xs text-ink-3">{edit ? "Takes about 15 seconds" : `${freeDays} days free · no card · 18+`}</p>
            </Footer>
          </>
        )}
      </div>
    </main>
  );
}

function Building({ kcal, protein, title }: { kcal?: number; protein?: number; title: string }) {
  const [i, setI] = useState(0);
  const [fact, setFact] = useState(0);
  useEffect(() => {
    // Rough pacing of the real work (4 AI calls in parallel, then code checks); the last step waits for the server.
    const a = setInterval(() => setI((x) => Math.min(x + 1, BUILD_STEPS.length - 1)), 3200);
    const f = setInterval(() => setFact((x) => (x + 1) % FACTS.length), 6000);
    return () => (clearInterval(a), clearInterval(f));
  }, []);
  return (
    <main className="stagger mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-10" aria-busy="true">
      <Mark size={40} busy />
      <h1 className="mt-6 text-[32px] leading-tight">{title}</h1>
      {kcal && <p className="mt-2 text-ink-2 tnum">{kcal.toLocaleString("en-US")} kcal · {protein} g protein a day</p>}
      <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-mist" aria-hidden="true">
        <div className="h-full rounded-full bg-volt transition-[width] duration-1000 ease-out" style={{ width: `${((i + 1) / BUILD_STEPS.length) * 92}%` }} />
      </div>
      <ol className="mt-6 space-y-3" aria-live="polite">
        {BUILD_STEPS.map((s, k) => (
          <li key={s} className={`flex items-center gap-3 transition ${k > i ? "text-ink-3" : ""}`}>
            <span className={`grid size-7 place-items-center rounded-full ${k < i ? "bg-volt" : "bg-mist"}`}>
              {k < i ? <Check size={14} weight="bold" className="animate-pop" /> : k === i ? <CircleNotch size={16} className="animate-spin" /> : null}
            </span>
            {s}
          </li>
        ))}
      </ol>
      <figure className="mt-auto rounded-2xl bg-mist p-5">
        <div key={fact} className="animate-rise">
          <blockquote className="text-[15px] leading-relaxed">{FACTS[fact].text}</blockquote>
          <figcaption className="mt-2 text-xs text-ink-3">{FACTS[fact].source}</figcaption>
        </div>
      </figure>
    </main>
  );
}

function Footer({ children }: { children: ReactNode }) {
  return (
    <div className="fixed inset-x-0 bottom-0 bg-gradient-to-t from-paper from-70% to-transparent pb-[max(1rem,env(safe-area-inset-bottom))] pt-8">
      <div className="mx-auto max-w-md px-5">{children}</div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <div>
      <dt className="text-paper/60">{label}</dt>
      <dd className="mt-0.5 text-lg font-bold tnum">{value}</dd>
      {sub && <dd className="text-xs text-paper/60">{sub}</dd>}
    </div>
  );
}

function Group({ legend, note, children }: { legend: string; note?: string; children: ReactNode }) {
  return (
    <fieldset className="mt-7">
      <legend className="text-sm font-medium text-ink-2">{legend}</legend>
      <div className="mt-2.5 flex flex-wrap gap-2">{children}</div>
      {note && <p className="mt-2 text-xs text-ink-3">{note}</p>}
    </fieldset>
  );
}

function Chip(p: { type: "radio" | "checkbox"; name: string; checked: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label className="cursor-pointer">
      <input type={p.type} name={p.name} checked={p.checked} onChange={p.onChange} className="peer sr-only" />
      <span className="inline-flex h-10 items-center rounded-full border border-line px-4 text-[15px] transition active:scale-95 peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">
        {p.children}
      </span>
    </label>
  );
}

// Feet and inches ("5", "9") and pounds for a height in cm and a weight in kg.
function ftIn(cm: number) {
  const inches = Math.round(cm / 2.54);
  return [String(Math.floor(inches / 12)), String(inches % 12)] as const;
}
const lbOf = (kg: number) => String(Math.round(kg / 0.45359237));

function NumField(p: { label: ReactNode; unit: string; value: string; onChange: (v: string) => void; bad?: boolean; hint?: string }) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink-2">{p.label}</span>
      <span className={`mt-1.5 flex h-12 items-center rounded-xl border px-3.5 transition focus-within:border-ink ${p.bad ? "border-alert" : "border-line"}`}>
        <input inputMode="decimal" autoComplete="off" value={p.value} aria-invalid={p.bad || undefined}
          onChange={(e) => p.onChange(e.target.value.replace(/[^\d.,]/g, ""))}
          className="w-full min-w-0 bg-transparent text-lg tnum outline-none" />
        <span className="text-sm text-ink-3">{p.unit}</span>
      </span>
      {p.bad && p.hint && <span className="mt-1 block text-xs text-alert">{p.hint}</span>}
    </label>
  );
}
