import { createServerClient } from "@supabase/ssr";
import { createClient, isAuthRetryableFetchError } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { cache } from "react";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;

// Per-request client that acts as the signed-in user (RLS applies).
export async function db() {
  const store = await cookies();
  return createServerClient(url, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        // Server Components can't set cookies; the proxy refreshes the session instead.
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {}
      },
    },
  });
}

// Bypasses RLS. Only for webhooks and cron, never with user-supplied ids unchecked.
export const admin = () =>
  createClient(url, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

// One Auth call per request however many components ask. getUser (not getClaims) so name and photo are fresh.
export const currentUser = cache(async () => {
  const supabase = await db();
  const { data, error } = await supabase.auth.getUser();
  // Auth unreachable is not "signed out": throw so the page offers Try again instead of the sign-up page.
  if (isAuthRetryableFetchError(error)) throw error;
  return { supabase, user: data.user };
});
