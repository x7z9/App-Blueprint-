import type { MetadataRoute } from "next";
import { IS_STATIC } from "@/lib/deployment";

// A static export prerenders this route at build time; without the marker Next
// refuses to collect it.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  const base = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
  return {
    // The CDN build has no API and no shareable blueprint URLs, so there is
    // nothing to disallow; the server build must keep /api out of the index.
    rules: [{ userAgent: "*", allow: "/", disallow: IS_STATIC ? [] : ["/api/"] }],
    sitemap: `${base}/sitemap.xml`,
  };
}
