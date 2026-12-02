import type { MetadataRoute } from "next";
import { categories } from "@/lib/domain/categories";
import { IS_STATIC } from "@/lib/deployment";

// Prerendered at build time for the static export.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const now = new Date();
  // /blueprints lists server-side history, which does not exist on a CDN build.
  const routes = IS_STATIC
    ? ["", "/wizard", "/library", "/method", "/security"]
    : ["", "/wizard", "/library", "/method", "/security", "/blueprints"];
  const pages = routes.map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.8,
  }));
  const categoryPages = categories.map((c) => ({
    url: `${base}/library/${c.id}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));
  return [...pages, ...categoryPages];
}
