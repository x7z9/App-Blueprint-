import type { NextConfig } from "next";

/**
 * Two build shapes, one codebase.
 *
 *   server (default)  `npm run build` — API routes, SQLite, nonce CSP.
 *   static            `NEXT_PUBLIC_DEPLOYMENT=static npm run build` — a pure
 *                     CDN bundle for GitHub Pages, generator runs in-browser.
 *
 * `NEXT_PUBLIC_DEPLOYMENT` must be read as a literal property access so Next
 * inlines it at build time.
 */
const isStatic = process.env.NEXT_PUBLIC_DEPLOYMENT === "static";

// GitHub Pages serves project sites from /<repo>, so assets and links need a
// matching base path. Set NEXT_PUBLIC_BASE_PATH="/App-Blueprint-" at build time
// (the Pages workflow does). User/org sites would leave it empty.
const basePath = normalizeBasePath(process.env.NEXT_PUBLIC_BASE_PATH);

function normalizeBasePath(value: string | undefined): string {
  if (!value) return "";
  const trimmed = value.trim().replace(/\/+$/, "");
  if (trimmed === "" || trimmed === "/") return "";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

// A self-hosted deploy still needs an absolute origin for sitemap, OpenAPI
// servers, and share links. Resolve it once here so the app can start.
if (!process.env.NEXT_PUBLIC_APP_URL) {
  const fallback =
    isStatic && basePath
      ? `https://${process.env.GITHUB_REPOSITORY_OWNER ?? "localhost"}.github.io${basePath}`
      : `http://localhost:${process.env.PORT ?? "3000"}`;
  process.env.NEXT_PUBLIC_APP_URL = fallback;
  if (process.env.NODE_ENV === "production" && !isStatic) {
    console.warn(
      "[blueprint-ai] NEXT_PUBLIC_APP_URL is not set; defaulting to " +
        process.env.NEXT_PUBLIC_APP_URL +
        ". Set it to your public origin before exposing this deployment.",
    );
  }
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: isStatic ? "export" : "standalone",
  poweredByHeader: false,
  // Static export has no image optimiser to call.
  images: { unoptimized: true },
  basePath,
  assetPrefix: basePath || undefined,
  // Emit /path/index.html so the CDN serves clean URLs without rewrites.
  trailingSlash: true,
  // Server-only routes use a `.server.ts` suffix so they can be excluded from
  // the static page graph without moving files. In a normal build every
  // extension is routable, so API handlers keep working exactly as before.
  pageExtensions: isStatic ? ["tsx", "ts", "jsx", "js"] : ["tsx", "ts", "jsx", "js", "server.ts"],
  experimental: {
    // Server Actions are part of the security surface: cap payloads.
    serverActions: { bodySizeLimit: "512kb" },
  },
  ...(isStatic
    ? {}
    : {
        async headers() {
          return [
            {
              // Defense in depth for static assets; document routes get a
              // per-request nonce-based CSP from middleware.ts.
              source: "/:path*",
              headers: [
                { key: "X-Content-Type-Options", value: "nosniff" },
                { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
                { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
                {
                  key: "Permissions-Policy",
                  value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
                },
              ],
            },
          ];
        },
      }),
};

export default nextConfig;
