import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tailwind v4 runs as a Turbopack loader
  images: { remotePatterns: [{ hostname: "lh3.googleusercontent.com" }] }, // Google profile photos
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
  // Every tab has its own path; old links, installed apps and push taps still open /app.
  redirects: async () => [
    { source: "/app", destination: "/app/today", permanent: false },
    { source: "/app/expert", destination: "/app/expert/calls", permanent: false },
  ],
  // keep next dev from writing AGENTS.md into this repo
  agentRules: false,
  // useOffline: a tab tapped offline waits on its skeleton and loads when the network is back.
  experimental: { agentUpgrade: false, useOffline: true },
};

export default nextConfig;
