#!/usr/bin/env node
/**
 * Swap route files for the requested build shape.
 *
 * Why this exists: Next.js requires the `dynamic` route segment config to be a
 * literal string it can read at compile time. It cannot be computed from an
 * environment variable. The server build needs `force-dynamic` (a share id is
 * a capability token resolved per request) while the static export needs
 * `force-static` (there is no server). One file cannot be both, so each build
 * uses its own variant and this script stages the right one.
 *
 *   node scripts/prepare-static.mjs static    # CDN build  (GitHub Pages)
 *   node scripts/prepare-static.mjs server    # normal build (default)
 *
 * The script is idempotent and is always run before `next build`/`next dev`,
 * so a previously interrupted build cannot leave the wrong variant in place.
 */
import { copyFileSync, existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const mode = process.argv[2] === "static" ? "static" : "server";

/**
 * Each entry is a page that needs a different route segment config per build.
 * `server` and `static` name the committed variants; `active` is the file Next
 * actually reads.
 */
const SWAPS = [
  {
    dir: join(root, "app", "blueprint", "[shareId]"),
    active: "page.tsx",
    server: "page.server.tsx",
    static: "page.static.tsx",
  },
  {
    // History is database-backed; the static build shows an explanation.
    dir: join(root, "app", "blueprints"),
    active: "page.tsx",
    server: "page.server.tsx",
    static: "page.static.tsx",
  },
];

for (const swap of SWAPS) {
  const wanted = join(swap.dir, mode === "static" ? swap.static : swap.server);
  const active = join(swap.dir, swap.active);

  // Both variants are committed sources and must never be removed. Only the
  // generated `page.tsx` is disposable, and it is always rewritten wholesale.
  if (!existsSync(wanted)) {
    console.error(`[prepare-${mode}] missing build variant: ${wanted}`);
    process.exit(1);
  }
  if (wanted === active) {
    console.error(`[prepare-${mode}] refusing to overwrite source file ${active}`);
    process.exit(1);
  }

  copyFileSync(wanted, active);

  // Guard against a silent mismatch: the file Next will read must be the one
  // this script just wrote.
  const written = readFileSync(active, "utf8");
  const expected = readFileSync(wanted, "utf8");
  if (written !== expected) {
    console.error(`[prepare-${mode}] failed to stage ${active}`);
    process.exit(1);
  }

  console.log(`[prepare-${mode}] ${swap.active} <- ${mode === "static" ? swap.static : swap.server}`);
}

// Keep generated variants out of the way of the type checker's file watcher.
writeFileSync(join(root, ".build-mode"), `${mode}\n`);
