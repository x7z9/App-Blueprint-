/**
 * Text input hardening.
 *
 * User text is stored and echoed back inside generated documents. Normalising
 * at the boundary prevents homoglyph-based filter bypasses, control-character
 * injection into logs, and unbounded field growth.
 */

/** Invisible or direction-changing characters used to spoof text in reviews/logs. */
const INVISIBLE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g;

export function stripControlCharacters(input: string): string {
  return input.replace(INVISIBLE, "");
}

export function collapseWhitespace(input: string): string {
  return input.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
}

export function normaliseText(input: unknown, maxLength: number): string {
  if (typeof input !== "string") return "";
  const cleaned = collapseWhitespace(stripControlCharacters(input.normalize("NFC")));
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength).trim() : cleaned;
}

/**
 * Convert a display name into a safe slug. Used for share ids and file names.
 * Collisions are the caller's responsibility (append a random suffix).
 */
export function slugify(input: string, maxLength = 60): string {
  const slug = stripControlCharacters(input)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, maxLength)
    .replace(/-+$/g, "");
  return slug || "blueprint";
}

/** Escape text for inclusion in a CSV field to prevent formula injection. */
export function csvCell(value: unknown): string {
  const raw = value === null || value === undefined ? "" : String(value);
  // Leading =, +, -, @, tab or CR can turn a cell into a formula in spreadsheets.
  const guarded = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${guarded.replace(/"/g, '""')}"`;
}
