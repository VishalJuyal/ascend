import { NextResponse } from "next/server";
import { db } from "@/lib/supabase/server";

// Google sends people back here with a one-time code.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const raw = url.searchParams.get("next") ?? "/app";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : "/app";
  const code = url.searchParams.get("code");
  if (code) {
    const supabase = await db();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Prefill the name from Google if we don't have one yet; it's editable in Me.
      const name = data.user.user_metadata?.full_name ?? data.user.user_metadata?.name;
      if (name) await supabase.from("profiles").update({ name }).eq("id", data.user.id).is("name", null);
      return NextResponse.redirect(new URL(next, url.origin));
    }
  }
  // e.g. linking a Google account that already belongs to another Ascend account
  const why = url.searchParams.get("error_code") === "identity_already_exists" ? "exists" : (url.searchParams.get("error_description") ?? "failed");
  return NextResponse.redirect(new URL(`${next}?auth_error=${encodeURIComponent(why)}`, url.origin));
}
