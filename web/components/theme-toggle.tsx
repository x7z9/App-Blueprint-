"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { applyTheme, readTheme, writeTheme, type Theme } from "@/lib/ui/theme";
import { cn } from "@/lib/ui/cn";

const OPTIONS: { value: Theme; label: string; Icon: typeof Sun }[] = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
];

function subscribe(callback: () => void): () => void {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", callback);
  window.addEventListener("storage", callback);
  return () => {
    media.removeEventListener("change", callback);
    window.removeEventListener("storage", callback);
  };
}

export function ThemeToggle({ className }: { className?: string }) {
  // Server and first client render agree on "system"; after mount we read the
  // persisted value without a hydration mismatch.
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<Theme>("system");
  const prefersDark = useSyncExternalStore(
    subscribe,
    () => window.matchMedia("(prefers-color-scheme: dark)").matches,
    () => false,
  );

  useEffect(() => {
    setTheme(readTheme());
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) applyTheme(theme);
  }, [theme, mounted, prefersDark]);

  function choose(next: Theme): void {
    setTheme(next);
    writeTheme(next);
  }

  return (
    <div
      className={cn("inline-flex items-center gap-0.5 rounded-md border border-[color:var(--border)] bg-[color:var(--surface-sunken)] p-0.5", className)}
      role="radiogroup"
      aria-label="Colour theme"
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = mounted && theme === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={active}
            title={label}
            onClick={() => choose(value)}
            className={cn(
              "inline-flex h-7 w-7 items-center justify-center rounded-[5px] transition-colors",
              active
                ? "bg-[color:var(--surface-raised)] text-[color:var(--text)] shadow-sm"
                : "text-[color:var(--text-subtle)] hover:text-[color:var(--text)]",
            )}
          >
            <Icon className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
