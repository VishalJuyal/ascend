"use server";

import { z } from "zod";
import { checkDocs, EXT, type DocKind } from "@/lib/expert-docs";
import { googleEmail } from "@/lib/profile";
import { admin, currentUser } from "@/lib/supabase/server";
import { validTimezone } from "@/lib/time";

type Fail = { error: string };

// Applicants sign in with Google first: approval turns that account into their expert login.
async function applicant() {
  const { user } = await currentUser();
  if (!user || user.is_anonymous) return { error: "Please continue with Google first." };
  const db = admin();
  const [{ data: expert }, { data: pending }] = await Promise.all([
    db.from("experts").select("id").eq("user_id", user.id).maybeSingle(),
    db.from("expert_applications").select("id").eq("user_id", user.id).eq("status", "new").limit(1).maybeSingle(),
  ]);
  if (expert) return { error: "You're already an Ascend expert." };
  if (pending) return { error: "We already have your application. Our team will be in touch." };
  return { user, db };
}

const Fields = z.object({
  name: z.string().trim().min(2, { error: "Please add your full name." }).max(80),
  phone: z.string().trim().max(24).regex(/^$|^\+?[\d\s().-]{7,}$/, { error: "That phone number doesn't look right. Leave it empty if you prefer email." }),
  kind: z.enum(["coach", "dietitian", "doctor", "creator"]),
  country: z.string().trim().min(2, { error: "Please add the country you practise in." }).max(60),
  timezone: z.string().refine(validTimezone).catch("UTC"),
  credentials: z.string().trim().min(10, { error: "Tell us about your certifications and experience in a few words." }).max(1500),
  links: z.string().trim().max(500),
});

const Docs = z.array(z.object({ kind: z.enum(["certificate", "id", "resume"]), type: z.string().max(100), size: z.number() })).max(6);

// Step 1: one-time upload links. Files go straight from the browser to private storage, so they never hit
// Vercel's 4.5 MB request limit; the bucket itself refuses anything over 2 MB or of another type.
export async function startApplication(raw: unknown, fields: unknown): Promise<Fail | { id: string; uploads: string[] }> {
  // The form is checked here too, so a typo shows before anything uploads.
  const f = Fields.safeParse(fields);
  if (!f.success) return { error: f.error.issues[0].message };
  const docs = Docs.safeParse(raw);
  if (!docs.success) return { error: "Something went wrong with your files. Please pick them again." };
  const bad = checkDocs(docs.data, f.data.kind);
  if (bad) return { error: bad };
  const a = await applicant();
  if (!a.user) return { error: a.error };
  const id = crypto.randomUUID();
  const links = await Promise.all(
    docs.data.map((d, i) => a.db.storage.from("expert-docs").createSignedUploadUrl(`${a.user.id}/${id}-${d.kind}-${i}.${EXT[d.type]}`)),
  );
  if (links.some((l) => l.error)) return { error: "Couldn't start the upload. Please try again." };
  return { id, uploads: links.map((l) => l.data!.signedUrl) };
}

// Step 2: the application, built from what actually landed in storage rather than what the browser claims.
export async function submitApplication(appId: string, raw: unknown): Promise<{ error?: string }> {
  const id = z.uuid().safeParse(appId);
  const f = Fields.safeParse(raw);
  if (!id.success) return { error: "Something went wrong. Please try again." };
  if (!f.success) return { error: f.error.issues[0].message };
  const a = await applicant();
  if (!a.user) return { error: a.error };
  const { data: objects, error } = await a.db.storage.from("expert-docs").list(a.user.id, { search: id.data, limit: 20 });
  if (error) return { error: "Couldn't check your files. Please try again." };
  // Names look like "<application id>-<kind>-<n>.<ext>".
  const docs = (objects ?? []).map((o) => ({
    path: `${a.user.id}/${o.name}`, kind: o.name.slice(id.data.length + 1).split("-")[0] as DocKind,
    type: String(o.metadata?.mimetype ?? ""), size: Number(o.metadata?.size ?? 0),
  }));
  const bad = checkDocs(docs, f.data.kind);
  if (bad) return { error: bad };
  const paths = (kind: DocKind) => docs.filter((d) => d.kind === kind).map((d) => d.path);
  const { error: saveError } = await a.db.from("expert_applications").insert({
    id: id.data, user_id: a.user.id, email: googleEmail(a.user) ?? a.user.email, ...f.data, phone: f.data.phone || null, links: f.data.links || null,
    certificate_paths: paths("certificate"), id_card_paths: paths("id"), resume_path: paths("resume")[0] ?? null,
  });
  if (saveError) return { error: "Couldn't send your application. Please try again." };
  return {};
}
