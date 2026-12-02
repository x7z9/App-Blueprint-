import Link from "next/link";
import { History } from "lucide-react";

import { Button } from "@/components/ui/button";

/**
 * Shown on the hosted (CDN) edition where there is no server-side history.
 * It explains the trade-off rather than leaving an empty table.
 */
export function StaticHistoryNotice() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-amber-400/15 text-amber-600 dark:text-amber-300">
        <History className="h-5 w-5" aria-hidden="true" />
      </span>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight">No history on the hosted edition</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[color:var(--text-muted)]">
        This site is served as static files from GitHub Pages. There is no database, so nothing is stored and there is
        no list of past blueprints. Every package is generated in your browser and discarded when you close the tab.
      </p>

      <div className="surface-card mt-8 p-6">
        <h2 className="text-sm font-semibold">What you get here, and what you do not</h2>
        <div className="mt-4 grid gap-6 sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[color:var(--text-subtle)]">Included</p>
            <ul className="mt-2 space-y-1.5 text-sm text-[color:var(--text-muted)]">
              <li>The full generator: all 33 documents</li>
              <li>Risk scoring and ASVS control selection</li>
              <li>ZIP, JSON, and Markdown export</li>
              <li>Nothing leaves your browser</li>
            </ul>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[color:var(--text-subtle)]">Not available</p>
            <ul className="mt-2 space-y-1.5 text-sm text-[color:var(--text-muted)]">
              <li>Saved history and share links</li>
              <li>Server-side rendering of packages</li>
              <li>Rate limiting and audit records</li>
              <li>AI enrichment, which needs a server key</li>
            </ul>
          </div>
        </div>
        <p className="mt-5 border-t border-[color:var(--border)] pt-4 text-xs leading-relaxed text-[color:var(--text-subtle)]">
          Run the full application locally with <code className="rounded bg-[color:var(--surface-sunken)] px-1.5 py-0.5 font-mono text-[11px]">npm run dev</code>{" "}
          to get persistence and shareable links. The repository README documents both deployment shapes.
        </p>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button href="/wizard" variant="accent" size="md">
          Build a blueprint
        </Button>
        <Link
          href="/"
          className="inline-flex h-10 items-center rounded-md border border-[color:var(--border-strong)] px-4 text-sm font-medium text-[color:var(--text)] transition-colors hover:bg-[color:var(--surface-sunken)]"
        >
          Back to the overview
        </Link>
      </div>
    </div>
  );
}
