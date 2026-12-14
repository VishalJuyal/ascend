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
  ],
  // keep next dev from writing AGENTS.md into this repo
  agentRules: false,
  // useOffline: a tab tapped offline waits on its skeleton and loads when the network is back.
  experimental: { agentUpgrade: false, useOffline: true },
};

export default nextConfig;
