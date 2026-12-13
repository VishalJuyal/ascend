"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui";
import { applyAsExpert } from "./actions";

const field = "mt-1.5 w-full rounded-xl border border-line px-3.5 outline-none focus:border-ink";

export function ApplyForm() {
  const [state, action, pending] = useActionState(applyAsExpert, { ok: false, error: "" });
  if (state.ok) return <p role="status" className="mt-8 rounded-2xl bg-volt/20 p-5">Thanks. We&apos;ll check your details and email you within a few days.</p>;
  return (
    <form action={action} className="mt-8 space-y-4">
      <label className="block"><span className="text-sm font-medium text-ink-2">Full name</span><input name="name" required autoComplete="name" className={`${field} h-12`} /></label>
      <label className="block"><span className="text-sm font-medium text-ink-2">Email</span><input name="email" type="email" required autoComplete="email" className={`${field} h-12`} /></label>
      <label className="block">
        <span className="text-sm font-medium text-ink-2">I am a</span>
        <select name="kind" required className={`${field} h-12 bg-paper`} defaultValue="coach">
          <option value="coach">Coach or trainer</option>
          <option value="dietitian">Dietitian or nutritionist</option>
          <option value="doctor">Doctor</option>
        </select>
      </label>
      <label className="block"><span className="text-sm font-medium text-ink-2">Country you practise in</span><input name="country" required className={`${field} h-12`} /></label>
      <label className="block">
        <span className="text-sm font-medium text-ink-2">Certifications and experience</span>
        <textarea name="credentials" required rows={4} className={`${field} py-3`} placeholder="e.g. NASM CPT, 6 years coaching. Doctors: licence number and issuing body." />
      </label>
      <label className="block"><span className="text-sm font-medium text-ink-2">Links (Instagram, YouTube, website)</span><input name="links" className={`${field} h-12`} /></label>
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      {state.error && <p role="alert" className="text-sm text-alert">{state.error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={pending}>{pending ? "Sending…" : "Apply"}</Button>
      <p className="text-xs text-ink-3">We verify every ID and certificate before you go live. Doctors give wellness advice only, in their licensed country.</p>
    </form>
  );
}
