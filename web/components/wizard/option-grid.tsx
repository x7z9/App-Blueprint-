"use client";

import type { ReactNode } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/ui/cn";

export interface Option {
  value: string;
  label: string;
  description?: string;
  icon?: ReactNode;
}

export function OptionGrid({
  name,
  options,
  value,
  onChange,
  columns = 2,
  multiple = false,
}: {
  name: string;
  options: Option[];
  value: string | string[];
  onChange: (next: string | string[]) => void;
  columns?: 1 | 2 | 3;
  multiple?: boolean;
}) {
  const selected = new Set(Array.isArray(value) ? value : [value]);

  function toggle(optionValue: string): void {
    if (multiple) {
      const next = new Set(selected);
      if (next.has(optionValue)) next.delete(optionValue);
      else next.add(optionValue);
      onChange(Array.from(next));
    } else {
      onChange(optionValue);
    }
  }

  return (
    <div
      role={multiple ? "group" : "radiogroup"}
      aria-label={name}
      className={cn("grid gap-2", columns === 1 ? "grid-cols-1" : columns === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2")}
    >
      {options.map((option) => {
        const isSelected = selected.has(option.value);
        return (
          <button
            key={option.value}
            type="button"
            role={multiple ? "checkbox" : "radio"}
            aria-checked={isSelected}
            onClick={() => toggle(option.value)}
            className={cn(
              "group relative flex items-start gap-3 rounded-lg border p-3.5 text-left transition-all",
              isSelected
                ? "border-amber-500 bg-amber-50 ring-1 ring-amber-500/30 dark:bg-amber-900/20"
                : "border-[color:var(--border)] bg-[color:var(--surface-raised)] hover:border-[color:var(--border-strong)] hover:shadow-[var(--shadow-card)]",
            )}
          >
            {option.icon ? (
              <span
                className={cn(
                  "mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md border",
                  isSelected
                    ? "border-amber-300 bg-amber-100 text-amber-700 dark:border-amber-700 dark:bg-amber-900/40 dark:text-amber-200"
                    : "border-[color:var(--border)] bg-[color:var(--surface-sunken)] text-[color:var(--text-muted)]",
                )}
                aria-hidden="true"
              >
                {option.icon}
              </span>
            ) : null}
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[color:var(--text)]">{option.label}</span>
                <span
                  className={cn(
                    "grid h-4 w-4 shrink-0 place-items-center rounded-full border transition-colors",
                    isSelected ? "border-amber-500 bg-amber-500 text-ink-950" : "border-[color:var(--border-strong)]",
                  )}
                  aria-hidden="true"
                >
                  {isSelected ? <Check className="h-2.5 w-2.5" strokeWidth={3} /> : null}
                </span>
              </span>
              {option.description ? (
                <span className="mt-1 block text-[12.5px] leading-relaxed text-[color:var(--text-muted)]">{option.description}</span>
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
