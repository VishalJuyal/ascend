import { headers } from "next/headers";

// This request's own address, so Google sign-in and Stripe come back to the link the person opened
// (a preview or the live vercel.app), where their session cookie lives. Vercel only routes this project's hosts here.
export async function site() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  if (!host) return process.env.NEXT_PUBLIC_SITE_URL!;
  return `${h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https")}://${host}`;
}

// Where to land after sign-in: only a path on this site. The URL parser also reads "/\x.com" or "/<tab>/x.com" as another host,
// and "/.//x.com" is a path here that becomes "//x.com", another host, when the redirect reads it again.
export function safeNext(next: string | null | undefined, origin: string) {
  const u = next && URL.canParse(next, origin) ? new URL(next, origin) : null;
  return u?.origin === new URL(origin).origin && !u.pathname.startsWith("//") ? u.pathname + u.search : "/app/today";
}

// Instagram, Facebook, TikTok and the like open links in their own browser, where Google won't let anyone sign in
// ("disallowed_useragent"), so those pages ask people to open the link in their real browser instead.
export const isInAppBrowser = (ua: string | null) =>
  /\b(Instagram|FBAN|FBAV|FB_IAB|FBIOS|Line\/|TikTok|musical_ly|BytedanceWebview|Snapchat|LinkedInApp|Pinterest)|; wv\)/i.test(ua ?? "");
