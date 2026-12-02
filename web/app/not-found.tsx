import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-sunken)]">
        <FileQuestion className="h-6 w-6 text-[color:var(--text-subtle)]" aria-hidden="true" />
      </span>
      <h1 className="mt-5 text-2xl font-semibold tracking-tight">Nothing here</h1>
      <p className="mt-2 text-sm text-[color:var(--text-muted)]">
        This page does not exist, or the share link has expired or was mistyped.
      </p>
      <div className="mt-6 flex gap-2">
        <Button href="/wizard" variant="accent">Build a blueprint</Button>
        <Button href="/" variant="secondary">Back home</Button>
      </div>
    </div>
  );
}
