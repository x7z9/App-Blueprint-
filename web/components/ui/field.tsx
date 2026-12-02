import type { ReactNode } from "react";
import { cn } from "@/lib/ui/cn";

/** Form field wrapper: label, hint, and error are wired for screen readers. */
export function Field({
  id,
  label,
  hint,
  error,
  required,
  children,
  className,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium text-[color:var(--text)]">
        {label}
        {required ? (
          <span className="ml-1 text-rust-500" aria-hidden="true">
            *
          </span>
        ) : (
          <span className="ml-1.5 text-[11px] font-normal text-[color:var(--text-subtle)]">optional</span>
        )}
      </label>
      {hint ? (
        <p id={hintId} className="text-xs text-[color:var(--text-muted)]">
          {hint}
        </p>
      ) : null}
      {children}
      {error ? (
        <p id={errorId} role="alert" className="text-xs font-medium text-rust-600 dark:text-rust-200">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export const inputClass =
  "h-10 w-full rounded-md border border-[color:var(--border-strong)] bg-[color:var(--surface)] px-3 text-sm text-[color:var(--text)] placeholder:text-[color:var(--text-subtle)] transition-colors focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/25 disabled:opacity-60";

export const textareaClass =
  "min-h-24 w-full rounded-md border border-[color:var(--border-strong)] bg-[color:var(--surface)] px-3 py-2 text-sm text-[color:var(--text)] placeholder:text-[color:var(--text-subtle)] transition-colors focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/25";

export const selectClass = inputClass + " appearance-none bg-no-repeat pr-9";
