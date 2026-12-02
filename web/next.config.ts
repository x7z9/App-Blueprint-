import type { NextConfig } from "next";

// A self-hosted deploy still needs an absolute origin for sitemap, OpenAPI
// servers, and share links. Resolve it once here so the app can start.
if (!process.env.NEXT_PUBLIC_APP_URL) {
  const port = process.env.PORT ?? "3000";
  process.env.NEXT_PUBLIC_APP_URL = `http://localhost:${port}`;
  if (process.env.NODE_ENV === "production") {
    console.warn(
      "[blueprint-ai] NEXT_PUBLIC_APP_URL is not set; defaulting to " +
        process.env.NEXT_PUBLIC_APP_URL +
        ". Set it to your public origin before exposing this deployment.",
    );
  }
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: "standalone",
  poweredByHeader: false,
  experimental: {
    // Server Actions are part of the security surface: cap payloads.
    serverActions: { bodySizeLimit: "512kb" },
  },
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
};

export default nextConfig;
