import type { MetadataRoute } from "next";
import { PAGES } from "./(marketing)/plans/[slug]/pages";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/sample", "/legal", "/experts/apply", ...Object.keys(PAGES).map((s) => `/plans/${s}`)].map((path) => ({ url: `${SITE}${path === "/" ? "" : path}` }));
}
