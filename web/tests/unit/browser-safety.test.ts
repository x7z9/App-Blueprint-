import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The static (GitHub Pages) build runs the generator in the browser, where
 * `node:crypto`, `node:fs`, and `node:sqlite` do not exist. A single stray
 * import would break generation for every visitor while the server build kept
 * working — exactly the kind of defect that only shows up in production.
 *
 * These tests walk the modules the browser must be able to execute and assert
 * they import nothing Node-specific. They are a structural guarantee, not a
 * simulation: if this passes, the bundle can load in a browser.
 */

const ROOT = new URL("../../", import.meta.url).pathname;

/** Modules that ship to the browser in the static build. */
const BROWSER_SAFE_TREES = [
  "lib/domain",
  "lib/generator",
  "lib/export",
  "lib/security",
  "lib/ui",
];

const NODE_SPECIFIERS = [
  /from\s+["']node:/,
  /require\(\s*["']node:/,
  /from\s+["'](fs|path|crypto|sqlite|os|url|stream|buffer|http|https|zlib|child_process)["']/,
];

function walk(dir: string): string[] {
  const out: string[] = [];
  let entries: string[];
  try {
    entries = readdirSync(dir);
  } catch {
    return out;
  }
  for (const entry of entries) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) out.push(...walk(full));
    else if (/\.(ts|tsx)$/.test(entry) && !entry.endsWith(".test.ts")) out.push(full);
  }
  return out;
}

describe("browser safety", () => {
  const files = BROWSER_SAFE_TREES.flatMap((tree) => walk(join(ROOT, tree)));

  it("finds the modules it is meant to check", () => {
    // A silently empty list would make every assertion below vacuous.
    expect(files.length).toBeGreaterThan(20);
    expect(files.some((f) => f.includes("lib/generator/index.ts"))).toBe(true);
    expect(files.some((f) => f.includes("lib/export/zip.ts"))).toBe(true);
  });

  it("imports no Node builtins from browser-shipped modules", () => {
    const offenders: string[] = [];
    for (const file of files) {
      const source = readFileSync(file, "utf8");
      for (const pattern of NODE_SPECIFIERS) {
        if (pattern.test(source)) {
          offenders.push(`${file.replace(ROOT, "")} matches ${pattern}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it("keeps server-only code out of the generator", () => {
    const generatorSource = readFileSync(join(ROOT, "lib/generator/index.ts"), "utf8");
    expect(generatorSource).not.toContain("@/lib/server");
  });

  it("keeps the export package free of Node buffering APIs", () => {
    for (const file of ["lib/export/zip.ts", "lib/export/package.ts"]) {
      const source = readFileSync(join(ROOT, file), "utf8");
      expect(source, file).not.toContain("Buffer");
    }
  });

  it("still isolates genuine server code behind lib/server", () => {
    // The mirror of the rule above: if SQLite stopped being server-only, the
    // static build would break in a way these tests should catch.
    const dbSource = readFileSync(join(ROOT, "lib/server/db.ts"), "utf8");
    expect(dbSource).toContain("node:sqlite");
  });
});
