import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tailwind v4 runs as a Turbopack loader
  // Google profile photos, and expert photos in this project's public bucket
  images: { remotePatterns: [{ hostname: "lh3.googleusercontent.com" }, new URL(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/expert-photos/**`)] },
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
  // Every tab has its own path; old links, installed apps and push taps still open /app.
  redirects: async () => [
    { source: "/app", destination: "/app/today", permanent: false },
    { source: "/app/expert", destination: "/app/expert/calls", permanent: false },
    { source: "/app/train/squat", destination: "/app/train/workout-check", permanent: true }, // its old name, from when it checked only squats
    { source: "/favicon.ico", destination: "/icon.svg", permanent: true }, // browsers and crawlers still ask for it
  ],
  // No other site can frame Ascend (a hidden frame can trick a tap), and browsers take each file as the type it's sent as.
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
  // PostHog through our own domain (src/instrumentation-client.ts). Its paths end in a slash, so Next mustn't redirect them.
  rewrites: async () => [
    { source: "/lift/static/:path*", destination: "https://us-assets.i.posthog.com/static/:path*" },
    { source: "/lift/array/:path*", destination: "https://us-assets.i.posthog.com/array/:path*" },
    { source: "/lift/:path*", destination: "https://us.i.posthog.com/:path*" },
  ],
  skipTrailingSlashRedirect: true,
  // keep next dev from writing AGENTS.md into this repo
  agentRules: false,
  // useOffline: a tab tapped offline waits on its skeleton and loads when the network is back.
  experimental: { agentUpgrade: false, useOffline: true },
};

export default nextConfig;
