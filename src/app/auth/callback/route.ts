import { NextResponse } from "next/server";
import { isFreeEmail } from "@/lib/plans";
import { googleEmail, googleMetaToCopy } from "@/lib/profile";
import { safeNext } from "@/lib/site";
import { admin, db } from "@/lib/supabase/server";

// Google sends people back here with a one-time code.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const next = safeNext(url.searchParams.get("next"), url.origin);
  const code = url.searchParams.get("code");
  if (code) {
    const supabase = await db();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const copy = googleMetaToCopy(data.user);
      const meta = (copy && (await supabase.auth.updateUser({ data: copy })).data.user?.user_metadata) || data.user.user_metadata;
      // Prefill the name from Google if we don't have one yet; it's editable in Me.
      const name = meta?.full_name ?? meta?.name;
      if (name) await supabase.from("profiles").update({ name }).eq("id", data.user.id).is("name", null);
      // Gifts go by the email Google vouches for, not user.email, so nobody can claim someone else's.
      if (isFreeEmail(googleEmail(data.user))) {
        await admin().from("subscriptions").upsert({ user_id: data.user.id, plan: "coach_monthly", status: "active", current_period_end: null, updated_at: new Date().toISOString() });
      } else {
        // Taken off the list: the gift goes (a paid subscription always has its Stripe customer).
        await admin().from("subscriptions").delete().eq("user_id", data.user.id).is("stripe_customer_id", null);
      }
      return NextResponse.redirect(new URL(next, url.origin));
    }
  }
  // e.g. linking a Google account that already belongs to another Ascend account
  const why = url.searchParams.get("error_code") === "identity_already_exists" ? "exists" : (url.searchParams.get("error_description") ?? "failed");
  const back = new URL(next, url.origin); // next can carry its own query, like /start?ref=…
  back.searchParams.set("auth_error", why);
  return NextResponse.redirect(back);
}
