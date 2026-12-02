/**
 * Build-time deployment mode.
 *
 * Blueprint AI ships in two shapes from one codebase:
 *
 *   "server"  the default. API routes, SQLite persistence, per-request CSP
 *             nonces, rate limiting. This is the full product.
 *   "static"  a CDN build for GitHub Pages. There is no server, so the
 *             generator runs in the browser. Nothing is persisted or shared.
 *
 * The mode is decided at build time from `NEXT_PUBLIC_DEPLOYMENT`. It must be
 * read through a literal `process.env.NEXT_PUBLIC_*` reference so Next can
 * inline it into the client bundle; destructuring `process.env` would leave a
 * runtime lookup that the browser cannot resolve.
 */

export type DeploymentMode = "server" | "static";

export const DEPLOYMENT: DeploymentMode =
  process.env.NEXT_PUBLIC_DEPLOYMENT === "static" ? "static" : "server";

/** True when the app is a CDN build with no API routes or persistence. */
export const IS_STATIC = DEPLOYMENT === "static";
