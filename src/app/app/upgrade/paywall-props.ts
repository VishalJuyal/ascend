import type { User } from "@supabase/supabase-js";
import { headers } from "next/headers";
import { isInAppBrowser } from "@/lib/site";

/** What the paywall needs from this request: the currency, whether a guest saves their account first, and demo mode. */
export async function paywallProps(user: User, authError?: string | string[]) {
  const h = await headers();
  return {
    currency: h.get("x-vercel-ip-country") === "IN" ? ("inr" as const) : ("usd" as const),
    guest: user.is_anonymous ? { inApp: isInAppBrowser(h.get("user-agent")), authError: typeof authError === "string" ? authError : undefined } : undefined,
    demo: !!process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_"),
  };
}
