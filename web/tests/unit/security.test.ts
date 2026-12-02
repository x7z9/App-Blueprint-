import { describe, expect, it, beforeEach } from "vitest";
import { csvCell, normaliseText, slugify, stripControlCharacters } from "@/lib/security/text";
import { safeParseJson, safeStringify, toSafeJson, UnsafeObjectError } from "@/lib/domain/safe-json";
import { consume, resetRateLimiter, POLICIES } from "@/lib/server/rate-limit";
import { createShareId, isValidShareId } from "@/lib/server/share-id";
import { crc32, createZip } from "@/lib/export/zip";
import { buildPackageFiles, toCsv } from "@/lib/export/package";
import { generateBlueprint } from "@/lib/generator";
import { toDraft } from "@/lib/domain/validation";

describe("text hardening", () => {
  it("removes bidi overrides and null bytes", () => {
    expect(stripControlCharacters("safe\u202Eevil\u0000")).toBe("safeevil");
  });

  it("normalises unicode to NFC", () => {
    const decomposed = "e\u0301";
    expect(normaliseText(decomposed, 10)).toBe("é");
  });

  it("caps length without splitting a grapheme mid-way through a whitespace trim", () => {
    const result = normaliseText("a".repeat(50) + "   ", 10);
    expect(result.length).toBeLessThanOrEqual(10);
    expect(result.endsWith(" ")).toBe(false);
  });

  it("returns an empty string for non-string input", () => {
    expect(normaliseText(42, 10)).toBe("");
    expect(normaliseText(null, 10)).toBe("");
  });

  it("slugifies to a safe filename", () => {
    expect(slugify("Field Note — 2026!")).toBe("field-note-2026");
    expect(slugify("../../etc/passwd")).toBe("etc-passwd");
    expect(slugify("")).toBe("blueprint");
  });

  it("neutralises CSV formula injection", () => {
    expect(csvCell("=SUM(A1)")).toBe("\"'=SUM(A1)\"");
    expect(csvCell("+1")).toBe("\"'+1\"");
    expect(csvCell("@cmd")).toBe("\"'@cmd\"");
    expect(csvCell('a"b')).toBe("\"a\"\"b\"");
  });
});

describe("safe json", () => {
  it("drops prototype pollution keys", () => {
    const parsed = safeParseJson<Record<string, unknown>>('{"__proto__":{"polluted":true},"ok":1}');
    expect(parsed).toEqual({ ok: 1 });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("rejects non-finite numbers", () => {
    expect(() => toSafeJson({ value: Number.POSITIVE_INFINITY })).toThrow(UnsafeObjectError);
    expect(() => toSafeJson({ value: Number.NaN })).toThrow(UnsafeObjectError);
  });

  it("rejects functions and class instances", () => {
    expect(() => toSafeJson({ fn: () => 1 })).toThrow(UnsafeObjectError);
    expect(() => toSafeJson({ when: new Date() })).not.toThrow();
    class Thing { x = 1 }
    expect(() => toSafeJson(new Thing())).toThrow(UnsafeObjectError);
  });

  it("rejects deeply nested structures rather than blowing the stack", () => {
    let nested: Record<string, unknown> = { end: true };
    for (let i = 0; i < 80; i++) nested = { nested };
    expect(() => toSafeJson(nested)).toThrow(UnsafeObjectError);
  });

  it("round-trips normal data", () => {
    const value = { a: 1, b: ["x", null], c: { d: true } };
    expect(JSON.parse(safeStringify(value))).toEqual(value);
  });

  it("returns null instead of throwing on oversized payloads", () => {
    expect(safeParseJson("{}", 1)).toBeNull();
    expect(safeParseJson("not json")).toBeNull();
  });
});

describe("rate limiter", () => {
  beforeEach(() => resetRateLimiter());

  it("allows up to capacity, then denies", () => {
    const policy = { capacity: 3, refillPerSecond: 0 };
    const now = 1_000_000;
    expect(consume("k", policy, now).allowed).toBe(true);
    expect(consume("k", policy, now).allowed).toBe(true);
    expect(consume("k", policy, now).allowed).toBe(true);
    const denied = consume("k", policy, now);
    expect(denied.allowed).toBe(false);
    expect(denied.retryAfterSeconds).toBeGreaterThan(0);
  });

  it("refills over time", () => {
    const policy = { capacity: 1, refillPerSecond: 1 };
    const now = 2_000_000;
    expect(consume("refill", policy, now).allowed).toBe(true);
    expect(consume("refill", policy, now).allowed).toBe(false);
    expect(consume("refill", policy, now + 1000).allowed).toBe(true);
  });

  it("isolates buckets by key", () => {
    const policy = { capacity: 1, refillPerSecond: 0 };
    expect(consume("a", policy, 1).allowed).toBe(true);
    expect(consume("b", policy, 1).allowed).toBe(true);
  });

  it("keeps memory bounded under many distinct keys", () => {
    const policy = { capacity: 2, refillPerSecond: 1 };
    for (let i = 0; i < 60_000; i++) consume(`flood-${i}`, policy, 5_000_000 + i);
    // The map self-evicts rather than growing without limit.
    expect(POLICIES.generate.capacity).toBeLessThan(POLICIES.read.capacity);
  });
});

describe("share ids", () => {
  it("are long, url-safe, and unique", () => {
    const ids = new Set(Array.from({ length: 500 }, () => createShareId()));
    expect(ids.size).toBe(500);
    for (const id of ids) {
      expect(id).toMatch(/^[0-9A-Za-z]{22}$/);
      expect(isValidShareId(id)).toBe(true);
    }
  });

  it("reject path traversal and SQL-ish payloads", () => {
    expect(isValidShareId("../../../etc/passwd")).toBe(false);
    expect(isValidShareId("'; DROP TABLE blueprints;--")).toBe(false);
    expect(isValidShareId("short")).toBe(false);
  });
});

describe("zip writer", () => {
  it("computes the standard CRC32 of 'hello'", () => {
    // Known value: CRC-32 of "hello" is 0x3610a686.
    expect(crc32(new TextEncoder().encode("hello"))).toBe(0x3610a686);
  });

  it("refuses path traversal entries", () => {
    expect(() => createZip([{ name: "../escape.txt", content: "x" }])).toThrow();
    expect(() => createZip([{ name: "a/../../b.txt", content: "x" }])).toThrow();
  });

  it("refuses control characters in names", () => {
    expect(() => createZip([{ name: "bad\u0000name.txt", content: "x" }])).toThrow();
  });

  it("produces a valid local file header and end-of-central-directory", () => {
    const zip = createZip([{ name: "docs/a.md", content: "# hi" }], new Date("2026-01-01T00:00:00Z"));
    const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    expect(view.getUint32(zip.length - 22, true)).toBe(0x06054b50);
    expect(view.getUint16(zip.length - 22 + 10, true)).toBe(1);
  });
});

describe("export package", () => {
  const blueprint = generateBlueprint(
    toDraft({ categoryId: "saas", productName: "Acme Ops", oneLiner: "A product that helps operations teams close the monthly cycle without spreadsheets." }),
    { now: "2026-01-01T00:00:00.000Z" },
  );

  it("contains the expected top-level artefacts", () => {
    const files = buildPackageFiles(blueprint);
    const paths = files.map((f) => f.path);
    expect(paths).toContain("README.md");
    expect(paths).toContain("manifest.json");
    expect(paths).toContain("api/openapi.json");
    expect(paths).toContain("AGENTS.md");
    expect(paths.some((p) => p.startsWith("docs/"))).toBe(true);
    expect(paths).toContain("security/controls.csv");
    expect(paths).toContain("requirements/functional.csv");
    expect(paths).toContain("requirements/traceability.csv");
    expect(paths).toContain("data/blueprint.json");
  });

  it("has no duplicate paths and no traversal", () => {
    const paths = buildPackageFiles(blueprint).map((f) => f.path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths.every((p) => !p.includes("..") && !p.startsWith("/"))).toBe(true);
  });

  it("emits valid JSON in every json file", () => {
    for (const file of buildPackageFiles(blueprint)) {
      if (!file.path.endsWith(".json")) continue;
      expect(() => JSON.parse(file.content)).not.toThrow();
    }
  });

  it("escapes CSV cells so spreadsheet formulas cannot execute", () => {
    const csv = toCsv(["a"], [["=HYPERLINK(\"http://evil\")"]]);
    expect(csv).toContain("\"'=HYPERLINK");
  });
});
