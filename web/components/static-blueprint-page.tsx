"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CircleAlert } from "lucide-react";

import { BlueprintViewer } from "@/components/blueprint-viewer";
import { Button } from "@/components/ui/button";
import type { Blueprint } from "@/lib/domain/types";

const STORAGE_KEY = "blueprint:static";

/**
 * Client-side shell for the static build.
 *
 * The wizard generates the blueprint in the browser and stores it in
 * sessionStorage before navigating here. This component reads it back.
 *
 * sessionStorage rather than localStorage is deliberate: the blueprint can
 * describe regulated data and internal architecture, and a CDN build has no
 * server to delete it from. Closing the tab should end its life.
 */
export function StaticBlueprintPage() {
  const [state, setState] = useState<{ status: "loading" | "missing" | "corrupt" | "ready"; blueprint?: Blueprint }>(
    { status: "loading" },
  );

  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = window.sessionStorage.getItem(STORAGE_KEY);
    } catch {
      setState({ status: "missing" });
      return;
    }

    if (!raw) {
      setState({ status: "missing" });
      return;
    }

    try {
      const parsed = JSON.parse(raw) as Blueprint;
      // Trust nothing from storage: confirm it looks like a blueprint before
      // handing it to the viewer.
      if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.docs) || parsed.docs.length === 0) {
        setState({ status: "corrupt" });
        return;
      }
      setState({ status: "ready", blueprint: parsed });
    } catch {
      setState({ status: "corrupt" });
    }
  }, []);

  if (state.status === "ready" && state.blueprint) {
    return <BlueprintViewer blueprint={state.blueprint} shareId={state.blueprint.id} />;
  }

  if (state.status === "loading") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 sm:px-6" aria-busy="true">
        <div className="h-6 w-48 animate-pulse rounded bg-[color:var(--surface-sunken)]" />
        <div className="mt-4 h-3 w-full animate-pulse rounded bg-[color:var(--surface-sunken)]" />
        <div className="mt-2 h-3 w-2/3 animate-pulse rounded bg-[color:var(--surface-sunken)]" />
      </div>
    );
  }

  const corrupt = state.status === "corrupt";

  return (
    <div className="mx-auto max-w-2xl px-4 py-20 sm:px-6">
      <div className="surface-card p-8">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-amber-400/15 text-amber-600 dark:text-amber-300">
          <CircleAlert className="h-5 w-5" aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-xl font-semibold tracking-tight">
          {corrupt ? "That blueprint could not be read" : "This blueprint lives in your browser"}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-[color:var(--text-muted)]">
          {corrupt ? (
            <>
              The stored package was incomplete or in an unexpected format. Generating a fresh blueprint takes a few
              seconds and produces a new package.
            </>
          ) : (
            <>
              This is the static edition of Blueprint AI, hosted on GitHub Pages. There is no server, so nothing is
              saved, shared, or given a permanent link — the package is generated in your browser and kept only for
              this tab. That is a privacy guarantee, and it also means links cannot be reopened later.
            </>
          )}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button href="/wizard" variant="accent" size="md">
            {corrupt ? "Generate a new blueprint" : "Build a blueprint"}
          </Button>
          <Link
            href="/"
            className="inline-flex h-10 items-center rounded-md border border-[color:var(--border-strong)] px-4 text-sm font-medium text-[color:var(--text)] transition-colors hover:bg-[color:var(--surface-sunken)]"
          >
            Back to the overview
          </Link>
        </div>
        <p className="mt-6 border-t border-[color:var(--border)] pt-4 text-xs leading-relaxed text-[color:var(--text-subtle)]">
          Want shareable links, saved history, and server-side exports? Run the full application locally with{" "}
          <code className="rounded bg-[color:var(--surface-sunken)] px-1.5 py-0.5 font-mono text-[11px]">npm run dev</code>.
          The README explains the difference.
        </p>
      </div>
    </div>
  );
}
