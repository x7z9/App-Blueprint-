"use client";

import { useEffect } from "react";
import { CircleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ErrorBoundary({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Client-side logging only; never log user data from the error object.
    console.error(JSON.stringify({ level: "error", event: "client.error", digest: error.digest ?? null }));
  }, [error]);

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-lg border border-rust-200 bg-rust-50 dark:border-rust-600 dark:bg-rust-600/20">
        <CircleAlert className="h-6 w-6 text-rust-600 dark:text-rust-200" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">Something broke on our side</h1>
      <p className="mt-2 text-sm text-[color:var(--text-muted)]">
        The error was recorded. Retrying usually works; if it persists, quote the reference below.
      </p>
      {error.digest ? <p className="mt-3 font-mono text-[11px] text-[color:var(--text-subtle)]">ref: {error.digest}</p> : null}
      <div className="mt-6 flex gap-2">
        <Button onClick={reset} variant="accent">Try again</Button>
        <Button href="/" variant="secondary">Back home</Button>
      </div>
    </div>
  );
}
