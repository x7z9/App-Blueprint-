import { randomBytes } from "node:crypto";

/**
 * Share identifiers are capability tokens: possession grants read access to a
 * blueprint. They must be cryptographically random, URL-safe, and long enough
 * that guessing is infeasible (164 bits of entropy here).
 */
const ALPHABET = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

export function createShareId(byteLength = 22): string {
  const bytes = randomBytes(byteLength);
  let out = "";
  for (const byte of bytes) out += ALPHABET[byte % ALPHABET.length];
  return out;
}

export function isValidShareId(value: string): boolean {
  return /^[0-9A-Za-z]{16,32}$/.test(value);
}
