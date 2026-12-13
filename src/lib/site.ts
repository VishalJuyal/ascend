import { headers } from "next/headers";

// This request's own address, so Google sign-in and Stripe come back to the link the person opened
// (vercel.app or fit.glimtalk.com), where their session cookie lives. Vercel only routes this project's hosts here.
export async function site() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return process.env.NEXT_PUBLIC_SITE_URL!;
  return `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
}
