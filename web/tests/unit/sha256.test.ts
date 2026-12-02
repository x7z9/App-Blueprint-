import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";

import { sha256Hex } from "@/lib/security/sha256";

/**
 * The generator derives each blueprint's stable id from a SHA-256 of its intake.
 * Replacing `node:crypto` with a portable implementation is only safe if the
 * output is byte-identical, so this test compares against the real thing.
 */
describe("portable sha256", () => {
  const cases = [
    "",
    "a",
    "abc",
    "hello world",
    JSON.stringify({ categoryId: "saas", productName: "Fieldnote", notes: "" }),
    "x".repeat(55), // one byte short of a padding boundary
    "x".repeat(56), // exactly at the length-field boundary
    "x".repeat(63),
    "x".repeat(64), // exact block
    "x".repeat(65),
    "x".repeat(119),
    "x".repeat(120),
    "x".repeat(1000),
    "unicode: café · 日本語 · 🔐 · Ünïcödé",
    "\u0000\u0001\u0002 control characters",
  ];

  it.each(cases)("matches node:crypto for %j-like input", (input) => {
    const expected = createHash("sha256").update(input).digest("hex");
    expect(sha256Hex(input)).toBe(expected);
  });

  it("matches node:crypto across padding boundaries", () => {
    for (let length = 0; length <= 200; length++) {
      const input = "z".repeat(length);
      expect(sha256Hex(input), `length ${length}`).toBe(createHash("sha256").update(input).digest("hex"));
    }
  });

  it("matches for every byte value 0-255", () => {
    let input = "";
    for (let byte = 0; byte < 256; byte++) input += String.fromCharCode(byte);
    expect(sha256Hex(input)).toBe(createHash("sha256").update(input).digest("hex"));
  });

  it("produces a 64-character lowercase hex digest", () => {
    expect(sha256Hex("anything")).toMatch(/^[0-9a-f]{64}$/);
  });
});
