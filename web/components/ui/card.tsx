import type { ReactNode } from "react";
import { cn } from "@/lib/ui/cn";

export function Card({ children, className, as: Tag = "div" }: { children: ReactNode; className?: string; as?: "div" | "article" | "section" | "li" }) {
  return <Tag className={cn("surface-card p-5", className)}>{children}</Tag>;
}

export function CardHeader({ title, description, action, level = 2 }: { title: string; description?: string; action?: ReactNode; level?: 2 | 3 | 4 }) {
  const Heading = `h${level}` as "h2" | "h3" | "h4";
  return (
    <div className="mb-3 flex items-start justify-between gap-4">
      <div className="min-w-0">
        <Heading className="text-base font-semibold tracking-tight text-[color:var(--text)]">{title}</Heading>
        {description ? <p className="mt-1 text-sm text-[color:var(--text-muted)]">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function Stat({ label, value, hint, tone }: { label: string; value: ReactNode; hint?: string; tone?: "default" | "accent" }) {
  return (
    <div className="flex flex-col gap-1">
      <dt className="text-xs font-medium uppercase tracking-wider text-[color:var(--text-subtle)]">{label}</dt>
      <dd className={cn("text-2xl font-semibold tracking-tight tabular-nums", tone === "accent" ? "text-amber-600 dark:text-amber-300" : "text-[color:var(--text)]")}>{value}</dd>
      {hint ? <p className="text-xs text-[color:var(--text-muted)]">{hint}</p> : null}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-[color:var(--border-strong)] bg-[color:var(--surface-sunken)] px-6 py-12 text-center">
      <p className="text-sm font-semibold text-[color:var(--text)]">{title}</p>
      <p className="max-w-md text-sm text-[color:var(--text-muted)]">{description}</p>
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

export function Callout({ tone = "note", title, children }: { tone?: "note" | "warning" | "success"; title: string; children: ReactNode }) {
  const tones = {
    note: "border-ink-200 bg-ink-50 text-ink-800 dark:border-ink-700 dark:bg-ink-800/60 dark:text-ink-100",
    warning: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-900/25 dark:text-amber-100",
    success: "border-jade-200 bg-jade-50 text-jade-700 dark:border-jade-700 dark:bg-jade-700/20 dark:text-jade-100",
  } as const;
  return (
    <div className={cn("rounded-md border px-4 py-3 text-sm", tones[tone])} role={tone === "warning" ? "note" : undefined}>
      <p className="font-semibold">{title}</p>
      <div className="mt-1 leading-relaxed opacity-90">{children}</div>
    </div>
  );
}
