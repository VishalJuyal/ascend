// Product analytics with PostHog on every page: page views, clicks and where people stop. Cookieless, because the
// privacy notice promises no tracking cookies: nothing is stored on the device, and PostHog makes a daily visitor
// number on its servers from the IP and browser. The PostHog project's "cookieless tracking" setting must be on, or it
// drops these events. Off unless NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN is set; that token is public on purpose (it can only
// send events, not read them).
const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;

if (token) {
  // PostHog is big, so it loads in its own file and never holds up the page.
  void import("posthog-js").then(({ default: posthog }) =>
    posthog.init(token, {
      api_host: "/lift", // our own path, passed on to PostHog by next.config.ts, so ad blockers don't drop events
      ui_host: "https://us.posthog.com",
      defaults: "2026-08-30", // includes page views on every in-app navigation
      cookieless_mode: "always",
    }),
  );
}
