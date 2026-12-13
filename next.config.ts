import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Tailwind v4 runs as a Turbopack loader
  turbopack: { rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } } },
  // keep next dev from writing AGENTS.md into this repo
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
