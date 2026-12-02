import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { POLICIES, consume, type PolicyName } from "@/lib/server/rate-limit";
import { ConfigurationError, getEnv } from "@/lib/server/env";

/**
 * Shared HTTP helpers: consistent error envelopes, correlation ids, client
 * identity, and rate-limit enforcement.
 */

export interface ApiError {
  error: {
    code: string;
    message: string;
    correlationId: string;
    details?: { path: string; message: string }[];
  };
}

export function correlationId(): string {
  return randomUUID();
}

export function jsonOk<T>(data: T, init?: ResponseInit): NextResponse {
  return NextResponse.json(data, {
    ...init,
    headers: { "Cache-Control": "no-store", ...(init?.headers ?? {}) },
  });
}

export function jsonError(
  status: number,
  code: string,
  message: string,
  options: { details?: { path: string; message: string }[]; id?: string; headers?: Record<string, string> } = {},
): NextResponse<ApiError> {
  const id = options.id ?? correlationId();
  return NextResponse.json(
    { error: { code, message, correlationId: id, ...(options.details ? { details: options.details } : {}) } },
    {
      status,
      headers: { "Cache-Control": "no-store", "X-Correlation-Id": id, ...(options.headers ?? {}) },
    },
  );
}

/**
 * Resolve the client identity for rate limiting.
 *
 * X-Forwarded-For is only trusted when TRUST_PROXY=1, because an untrusted
 * client can otherwise choose its own bucket key and bypass every limit.
 */
export function clientKey(request: Request, scope: string): string {
  const env = getEnv();
  const headers = request.headers;

  if (env.TRUST_PROXY === 1) {
    const forwarded = headers.get("x-forwarded-for");
    if (forwarded) {
      const first = forwarded.split(",")[0]?.trim();
      if (first) return `${scope}:${first}`;
    }
    const realIp = headers.get("x-real-ip");
    if (realIp) return `${scope}:${realIp.trim()}`;
  }

  // Without a trusted proxy we cannot identify a client reliably. Use the
  // request's own header bag fingerprint as a coarse key and rely on the
  // platform-level limiter for IP accounting.
  const ua = headers.get("user-agent") ?? "unknown";
  const lang = headers.get("accept-language") ?? "-";
  return `${scope}:${hashKey(`${ua}|${lang}`)}`;
}

function hashKey(value: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

export type LimitOutcome =
  | { ok: true }
  | { ok: false; response: NextResponse<ApiError> };

export function enforceRateLimit(request: Request, policyName: PolicyName): LimitOutcome {
  let policy: (typeof POLICIES)[PolicyName];
  try {
    policy = POLICIES[policyName];
    // Touching the environment here means a misconfigured deployment fails
    // with an actionable 503 instead of a 500 from deep inside a handler.
    getEnv();
  } catch (error) {
    if (error instanceof ConfigurationError) {
      return {
        ok: false,
        response: jsonError(503, "deployment_misconfigured", `This deployment is missing required configuration: ${error.missing.join(", ")}`, {
          details: error.missing.map((m) => ({ path: m, message: "Set this environment variable and redeploy." })),
        }),
      };
    }
    throw error;
  }
  const key = `${policyName}:${clientKey(request, policyName)}`;
  const result = consume(key, policy);
  if (result.allowed) return { ok: true };

  return {
    ok: false,
    response: jsonError(429, "rate_limited", "Too many requests. Please wait and try again.", {
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "X-RateLimit-Limit": String(result.limit),
        "X-RateLimit-Remaining": "0",
      },
    }),
  };
}

/** Reject request bodies that are not JSON, or that claim to be but are not. */
export async function readJson(request: Request, maxBytes = 256 * 1024): Promise<{ ok: true; value: unknown } | { ok: false; response: NextResponse<ApiError> }> {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return { ok: false, response: jsonError(415, "unsupported_media_type", "Send a JSON body with Content-Type: application/json.") };
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
    return { ok: false, response: jsonError(413, "payload_too_large", "The request body is too large.") };
  }

  const text = await request.text();
  if (Buffer.byteLength(text, "utf8") > maxBytes) {
    return { ok: false, response: jsonError(413, "payload_too_large", "The request body is too large.") };
  }

  try {
    return { ok: true, value: JSON.parse(text) };
  } catch {
    return { ok: false, response: jsonError(400, "invalid_json", "The request body is not valid JSON.") };
  }
}

/** Origin check for state-changing requests (defence in depth with SameSite). */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true; // same-origin navigations and non-browser clients
  try {
    const requestUrl = new URL(request.url);
    const originUrl = new URL(origin);
    if (originUrl.host === requestUrl.host) return true;
    // The preview proxy terminates TLS; compare hostnames without ports.
    if (originUrl.hostname === requestUrl.hostname) return true;
    const allowed = getEnv().NEXT_PUBLIC_APP_URL;
    if (allowed) {
      try {
        if (new URL(allowed).hostname === originUrl.hostname) return true;
      } catch {
        /* ignore malformed config */
      }
    }
    return false;
  } catch {
    return false;
  }
}
