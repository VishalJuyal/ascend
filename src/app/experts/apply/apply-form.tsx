"use client";

import { FileArrowUp, X } from "@phosphor-icons/react";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui";
import { DoneMark } from "@/components/done-mark";
import { checkDocs, DOC_RULES, MAX_DOC_BYTES, minDocs, typeOf, type DocKind } from "@/lib/expert-docs";
import { startApplication, submitApplication } from "./actions";

const field = "mt-1.5 w-full rounded-xl border border-line px-3.5 outline-none focus:border-ink";
const KINDS = Object.keys(DOC_RULES) as DocKind[];
const mb = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);

// Phone photos are often 3 to 6 MB: big images are shrunk in the browser so an ID photo still fits under 2 MB.
async function shrink(file: File) {
  if (file.size <= MAX_DOC_BYTES || !typeOf(file).startsWith("image/")) return file;
  try {
    const img = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(img.width, img.height));
    const canvas = new OffscreenCanvas(Math.round(img.width * scale), Math.round(img.height * scale));
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.85 });
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file; // the size check below explains what to do
  }
}

export function ApplyForm({ name, email, again }: { name: string; email: string; again: boolean }) {
  const [files, setFiles] = useState<Record<DocKind, File[]>>({ certificate: [], id: [], resume: [] });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [sent, setSent] = useState(false);
  const [applicant, setApplicant] = useState("coach");

  async function add(kind: DocKind, input: HTMLInputElement) {
    const rule = DOC_RULES[kind];
    const chosen = [...(input.files ?? [])];
    input.value = ""; // picking the same file again still counts
    setBusy("Preparing your files…");
    const picked = await Promise.all(chosen.map(shrink));
    setBusy("");
    const big = picked.find((f) => f.size > MAX_DOC_BYTES);
    const next = [...(rule.max === 1 ? [] : files[kind]), ...picked.filter((f) => f.size <= MAX_DOC_BYTES)];
    setError(big ? `${big.name} is ${mb(big.size)}. Each file must be 2 MB or smaller.` : next.length > rule.max ? `${rule.label}: up to ${rule.max} files.` : "");
    setFiles((all) => ({ ...all, [kind]: next.slice(0, rule.max) }));
  }
  const remove = (kind: DocKind, i: number) => setFiles((all) => ({ ...all, [kind]: all[kind].filter((_, j) => j !== i) }));

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    form.set("timezone", Intl.DateTimeFormat().resolvedOptions().timeZone);
    const fields = Object.fromEntries(form);
    const all = KINDS.flatMap((kind) => files[kind].map((file) => ({ kind, file, type: typeOf(file) })));
    const meta = all.map(({ kind, type, file }) => ({ kind, type, size: file.size }));
    const bad = checkDocs(meta, applicant);
    if (bad) return setError(bad);
    setError("");
    try {
      setBusy("Getting ready…");
      const started = await startApplication(meta, fields);
      if ("error" in started) return setError(started.error);
      for (const [i, { file, type }] of all.entries()) {
        setBusy(`Uploading file ${i + 1} of ${all.length}…`);
        const res = await fetch(started.uploads[i], { method: "PUT", body: file, headers: { "content-type": type } });
        if (!res.ok) return setError(`Couldn't upload ${file.name}. Please try again.`);
      }
      setBusy("Sending…");
      const r = await submitApplication(started.id, fields);
      if (r.error) return setError(r.error);
      setSent(true);
    } catch {
      setError("Couldn't reach Ascend. Check your connection and try again.");
    } finally {
      setBusy("");
    }
  }

  if (sent) {
    return (
      <div role="status" className="mt-8 animate-rise rounded-3xl bg-volt/20 p-5">
        <DoneMark size={44} />
        <h2 className="mt-3 text-xl">Application sent</h2>
        <p className="mt-1 text-sm">Our team checks your documents and gets in touch within a few days. Your status stays on this page.</p>
      </div>
    );
  }
  return (
    <form onSubmit={submit} className="mt-8 space-y-5">
      {again && <p className="rounded-2xl bg-mist p-4 text-sm">Your last application wasn&apos;t approved. You&apos;re welcome to apply again with updated documents.</p>}
      <div className="rounded-2xl bg-mist p-4 text-sm">
        <p className="text-ink-2">Applying as</p>
        <p className="truncate font-semibold">{email}</p>
      </div>
      <label className="block"><span className="text-sm font-medium text-ink-2">Full name</span><input name="name" required defaultValue={name} autoComplete="name" maxLength={80} className={`${field} h-12`} /></label>
      <label className="block">
        <span className="text-sm font-medium text-ink-2">Phone (optional)</span>
        <input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={24} placeholder="+91 98765 43210" className={`${field} h-12`} />
        <span className="mt-1 block text-xs text-ink-3">So our team can call you. Members never see it.</span>
      </label>
      <label className="block">
        <span className="text-sm font-medium text-ink-2">I am a</span>
        <select name="kind" required className={`${field} h-12 bg-paper`} value={applicant} onChange={(e) => setApplicant(e.target.value)}>
          <option value="coach">Coach or trainer</option>
          <option value="dietitian">Dietitian or nutritionist</option>
          <option value="doctor">Doctor</option>
          <option value="creator">Fitness creator (Instagram, YouTube)</option>
        </select>
      </label>
      <label className="block"><span className="text-sm font-medium text-ink-2">Country you practise in</span><input name="country" required autoComplete="country-name" maxLength={60} className={`${field} h-12`} /></label>
      <label className="block">
        <span className="text-sm font-medium text-ink-2">{applicant === "creator" ? "Your audience and what you post" : "Certifications and experience"}</span>
        <textarea name="credentials" required rows={4} maxLength={1500} className={`${field} py-3`}
          placeholder={applicant === "creator" ? "e.g. 40k on Instagram, home workouts and Indian meal ideas, posting 3 years." : "e.g. NASM CPT, 6 years coaching. Doctors: licence number and issuing body."} />
      </label>
      <label className="block"><span className="text-sm font-medium text-ink-2">Links (Instagram, YouTube, website)</span><input name="links" maxLength={500} className={`${field} h-12`} /></label>

      {KINDS.map((kind) => {
        const rule = DOC_RULES[kind];
        return (
          <fieldset key={kind}>
            <legend className="text-sm font-medium text-ink-2">{rule.label}{minDocs(kind, applicant) ? "" : " (optional)"}</legend>
            <p className="text-xs text-ink-3">
              {rule.formats}, 2 MB or smaller{rule.max > 1 ? `, up to ${rule.max} files` : ""}.{kind === "id" ? " Add the back too if it has two sides." : ""}
            </p>
            {files[kind].length > 0 && (
              <ul className="mt-2 space-y-1.5">
                {files[kind].map((f, i) => (
                  <li key={`${f.name}-${i}`} className="flex items-center gap-3 rounded-xl bg-mist py-1.5 pl-3 pr-1.5 text-sm">
                    <span className="min-w-0 flex-1 truncate">{f.name}</span>
                    <span className="shrink-0 text-ink-3 tnum">{mb(f.size)}</span>
                    <button type="button" aria-label={`Remove ${f.name}`} disabled={!!busy} onClick={() => remove(kind, i)} className="grid size-8 place-items-center rounded-full hover:bg-line">
                      <X size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {files[kind].length < rule.max && (
              <label className="mt-2 flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-line text-[15px] font-semibold transition hover:border-ink has-focus-visible:outline-2 has-focus-visible:outline-ink">
                <FileArrowUp size={20} /> {files[kind].length ? "Add another" : `Add ${rule.noun}`}
                <input type="file" accept={rule.accept} multiple={rule.max > 1} disabled={!!busy} onChange={(e) => add(kind, e.currentTarget)} className="sr-only" />
              </label>
            )}
          </fieldset>
        );
      })}

      {error && <p role="alert" className="text-sm text-alert">{error}</p>}
      <Button type="submit" size="lg" className="w-full" disabled={!!busy}>{busy || "Send application"}</Button>
      <p className="text-xs text-ink-3">Your documents stay private: only our verification team sees them. Doctors give wellness advice only, in their licensed country.</p>
    </form>
  );
}
