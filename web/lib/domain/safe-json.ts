/**
 * Safe, depth-limited JSON serialisation.
 *
 * Blueprint payloads travel through databases (TEXT columns), share links
 * (base64url), and downloads. They must never contain functions, prototypes,
 * cycles, or prototypes pollution keys. These helpers guarantee that.
 */

const MAX_DEPTH = 64;
const MAX_ARRAY = 5_000;
const MAX_STRING = 200_000;

/** Keys that can poison object prototypes if merged by consumers. */
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

export class UnsafeObjectError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsafeObjectError";
  }
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Convert an arbitrary value into pure JSON data (no prototypes, no cycles).
 * Throws UnsafeObjectError when limits are exceeded so callers fail loudly.
 */
export function toSafeJson(value: unknown, depth = 0): unknown {
  if (depth > MAX_DEPTH) throw new UnsafeObjectError("Object exceeds maximum depth");
  if (value === null) return null;

  switch (typeof value) {
    case "string":
      return value.length > MAX_STRING ? value.slice(0, MAX_STRING) : value;
    case "number":
      if (!Number.isFinite(value)) throw new UnsafeObjectError("Non-finite number in payload");
      return value;
    case "boolean":
      return value;
    case "undefined":
      return undefined;
    case "bigint":
    case "symbol":
    case "function":
      throw new UnsafeObjectError(`Unsupported value type: ${typeof value}`);
    case "object":
      break;
  }

  if (Array.isArray(value)) {
    if (value.length > MAX_ARRAY) throw new UnsafeObjectError("Array exceeds maximum length");
    return value.map((item) => {
      const safe = toSafeJson(item, depth + 1);
      return safe === undefined ? null : safe;
    });
  }

  if (value instanceof Date) return value.toISOString();
  if (!isPlainObject(value)) {
    throw new UnsafeObjectError("Only plain objects may be serialised");
  }

  const out: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    const safe = toSafeJson(item, depth + 1);
    if (safe !== undefined) out[key] = safe;
  }
  return out;
}

export function safeStringify(value: unknown): string {
  return JSON.stringify(toSafeJson(value));
}

/** JSON.parse with a size guard; returns null instead of throwing. */
export function safeParseJson<T = unknown>(text: string, maxBytes = 8 * 1024 * 1024): T | null {
  if (typeof text !== "string" || text.length > maxBytes) return null;
  try {
    return JSON.parse(text, (key, val) => (FORBIDDEN_KEYS.has(key) ? undefined : val)) as T;
  } catch {
    return null;
  }
}

export function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    for (const key of Object.keys(value as object)) {
      deepFreeze((value as Record<string, unknown>)[key]);
    }
    Object.freeze(value);
  }
  return value;
}
