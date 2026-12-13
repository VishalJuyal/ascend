"use server";

import { z } from "zod";
import { admin } from "@/lib/supabase/server";

const Application = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().max(120),
  kind: z.enum(["coach", "dietitian", "doctor"]),
  country: z.string().trim().min(2).max(60),
  credentials: z.string().trim().min(10).max(1500),
  links: z.string().trim().max(500).optional(),
  website: z.string().max(0).optional(), // honeypot: people never fill it, bots do
});

export async function applyAsExpert(_: unknown, form: FormData) {
  const parsed = Application.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { ok: false, error: "Please fill in every field (credentials need a few words)." };
  const { website, ...row } = parsed.data;
  if (website) return { ok: true, error: "" }; // a bot: pretend it worked
  const { error } = await admin().from("expert_applications").insert(row);
  if (error) return { ok: false, error: "Couldn't send that. Please try again." };
  return { ok: true, error: "" };
}
