import { NextResponse, type NextRequest } from "next/server";

/**
 * Per-request Content-Security-Policy with a nonce.
 *
 * Named `proxy.ts` because Next 16 renamed the middleware convention; the old
 * `middleware.ts` name still works but logs a deprecation warning on every
 * build. This file never runs in the static (GitHub Pages) build, which has no
 * request pipeline — that build ships a static CSP from `public/_headers`.
 *
 * A static CSP cannot use nonces. Generating the policy here means every page
 * can be strict (`script-src 'self' 'nonce-…'`, no `unsafe-inline`) while still
 * allowing the small amount of hydration Next.js needs.
 *
 * style-src keeps 'unsafe-inline' because React and the framework emit inline
 * style attributes for streaming and layout. Script execution remains locked
 * down, which is the meaningful part of XSS defence.
 */

const isDev = process.env.NODE_ENV !== "production";

function makeNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

/** Hosts allowed to frame the app. Same-origin always wins. */
function frameAncestors(request: NextRequest): string[] {
  const ancestors = new Set<string>(["'self'"]);

  // The hosted preview embeds the app in an iframe from a sibling subdomain.
  const host = request.headers.get("host") ?? "";
  if (host.endsWith(".e2b.app")) {
    ancestors.add("https://*.e2b.app");
  }

  const extra = process.env.BLUEPRINT_FRAME_ANCESTORS ?? "";
  for (const entry of extra.split(",")) {
    const trimmed = entry.trim();
    if (trimmed && /^https:\/\/[a-z0-9.*-]+(:[0-9]+)?$/i.test(trimmed)) {
      ancestors.add(trimmed);
    }
  }
  return Array.from(ancestors);
}

export function proxy(request: NextRequest): NextResponse {
  const nonce = makeNonce();
  const ancestors = frameAncestors(request);

  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic' ${isDev ? "'unsafe-eval'" : ""}`.trim(),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    `frame-ancestors ${ancestors.join(" ")}`,
    "frame-src 'none'",
    "manifest-src 'self'",
    "worker-src 'self'",
    "upgrade-insecure-requests",
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("content-security-policy", csp);

  const response = NextResponse.next({ request: { headers: requestHeaders } });

  response.headers.set("content-security-policy", csp);
  response.headers.set("x-content-type-options", "nosniff");
  response.headers.set("referrer-policy", "strict-origin-when-cross-origin");
  response.headers.set("cross-origin-opener-policy", "same-origin");
  response.headers.set("cross-origin-resource-policy", "same-origin");
  response.headers.set(
    "permissions-policy",
    "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  );
  response.headers.set("x-frame-options", "SAMEORIGIN");

  if (!isDev) {
    response.headers.set("strict-transport-security", "max-age=63072000; includeSubDomains; preload");
  }

  return response;
}

export const config = {
  // Skip static assets and the favicon; they do not need a per-request nonce.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml).*)"],
};
