/**
 * In-process token-bucket rate limiter.
 *
 * Appropriate for a single-instance deployment. For multi-instance production,
 * back this with Redis (or your platform's KV store) using the same interface:
 * `consume(key, cost)` must be atomic. The interface is deliberately small so
 * swapping the implementation cannot change route behaviour.
 */

export interface RateLimitPolicy {
  /** Maximum tokens in the bucket. */
  capacity: number;
  /** Tokens replenished per second. */
  refillPerSecond: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  /** Seconds until at least one token is available. */
  retryAfterSeconds: number;
  limit: number;
}

interface Bucket {
  tokens: number;
  updatedAt: number;
}

export const POLICIES = {
  /** Cheap reads: page views, metadata lookups. */
  read: { capacity: 120, refillPerSecond: 4 },
  /** Writes and generation: expensive and abuse-sensitive. */
  write: { capacity: 20, refillPerSecond: 0.2 },
  /** Blueprint generation specifically: minutes of CPU if abused. */
  generate: { capacity: 8, refillPerSecond: 0.05 },
  /** AI enrichment: costs real money per call. */
  ai: { capacity: 5, refillPerSecond: 0.01 },
  /** Bulk downloads. */
  download: { capacity: 30, refillPerSecond: 0.5 },
} as const satisfies Record<string, RateLimitPolicy>;

export type PolicyName = keyof typeof POLICIES;

const buckets = new Map<string, Bucket>();
const MAX_BUCKETS = 50_000;

export function consume(
  bucketKey: string,
  policy: RateLimitPolicy,
  now = Date.now(),
): RateLimitResult {
  // Bound memory: a scripted attack must not be able to grow the map forever.
  if (buckets.size > MAX_BUCKETS) {
    evictOldest(Math.floor(MAX_BUCKETS * 0.1));
  }

  const existing = buckets.get(bucketKey);
  const elapsedSeconds = existing ? Math.max(0, (now - existing.updatedAt) / 1000) : 0;
  const tokens = Math.min(policy.capacity, (existing?.tokens ?? policy.capacity) + elapsedSeconds * policy.refillPerSecond);

  if (tokens < 1) {
    const deficit = 1 - tokens;
    const retryAfterSeconds = Math.max(1, Math.ceil(deficit / policy.refillPerSecond));
    buckets.set(bucketKey, { tokens, updatedAt: now });
    return { allowed: false, remaining: 0, retryAfterSeconds, limit: policy.capacity };
  }

  const next = tokens - 1;
  buckets.set(bucketKey, { tokens: next, updatedAt: now });
  return { allowed: true, remaining: Math.floor(next), retryAfterSeconds: 0, limit: policy.capacity };
}

function evictOldest(count: number): void {
  const entries = Array.from(buckets.entries()).sort((a, b) => a[1].updatedAt - b[1].updatedAt);
  for (const [key] of entries.slice(0, count)) buckets.delete(key);
}

/** Test hook. */
export function resetRateLimiter(): void {
  buckets.clear();
}

export function bucketCount(): number {
  return buckets.size;
}
