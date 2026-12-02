import type { MetadataRoute } from "next";
import { categories } from "@/lib/domain/categories";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const now = new Date();
  const pages = ["", "/wizard", "/library", "/method", "/security", "/blueprints"].map((path) => ({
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
