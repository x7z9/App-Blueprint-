"use client";

import { useState, type KeyboardEvent } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/ui/cn";

/**
 * Accessible tag field.
 *
 * Enter or comma adds a tag, Backspace on an empty input removes the last tag.
 * Values are trimmed, de-duplicated case-insensitively, and capped so a wall of
 * text cannot be smuggled through the list fields.
 */
export function TagInput({
  id,
  value,
  onChange,
  placeholder,
  maxItems = 12,
  maxLength = 80,
}: {
  id: string;
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  maxItems?: number;
  maxLength?: number;
}) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  function commit(raw: string): void {
    const tag = raw.trim().replace(/\s+/g, " ").slice(0, maxLength);
    if (!tag) return;
    if (value.length >= maxItems) {
      setError(`Add at most ${maxItems} items.`);
      return;
    }
    if (value.some((v) => v.toLowerCase() === tag.toLowerCase())) {
      setDraft("");
      setError("Already added.");
      return;
    }
    setError(null);
    onChange([...value, tag]);
    setDraft("");
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      commit(draft);
    } else if (event.key === "Backspace" && draft === "" && value.length > 0) {
      onChange(value.slice(0, -1));
    }
  }

  return (
    <div>
      <div
        className={cn(
          "flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border border-[color:var(--border-strong)] bg-[color:var(--surface)] px-2 py-1.5",
          "focus-within:border-amber-500 focus-within:ring-2 focus-within:ring-amber-500/25",
        )}
      >
        {value.map((tag) => (
          <span
            key={tag}
            className="inline-flex items-center gap-1 rounded border border-[color:var(--border)] bg-[color:var(--surface-sunken)] px-2 py-0.5 text-xs font-medium"
          >
            {tag}
            <button
              type="button"
              onClick={() => onChange(value.filter((v) => v !== tag))}
              className="rounded-sm text-[color:var(--text-subtle)] hover:text-rust-600"
              aria-label={`Remove ${tag}`}
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </span>
        ))}
        <input
          id={id}
          type="text"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={onKeyDown}
          onBlur={() => commit(draft)}
          placeholder={value.length === 0 ? placeholder : "Add another…"}
          maxLength={maxLength}
          className="min-w-32 flex-1 bg-transparent px-1 py-0.5 text-sm outline-none placeholder:text-[color:var(--text-subtle)]"
          aria-describedby={error ? `${id}-error` : `${id}-hint`}
        />
      </div>
      <p id={`${id}-hint`} className="mt-1 text-[11px] text-[color:var(--text-subtle)]">
        Press Enter to add. {value.length}/{maxItems} used.
      </p>
      {error ? (
        <p id={`${id}-error`} role="alert" className="mt-1 text-[11px] font-medium text-rust-600 dark:text-rust-200">
          {error}
        </p>
      ) : null}
    </div>
  );
}
