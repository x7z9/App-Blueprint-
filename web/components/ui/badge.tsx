import { cva, type VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";
import { cn } from "@/lib/ui/cn";

const badgeStyles = cva(
  "inline-flex items-center gap-1.5 rounded-full border font-medium leading-none",
  {
    variants: {
      tone: {
        neutral: "border-[color:var(--border-strong)] text-[color:var(--text-muted)] bg-[color:var(--surface-sunken)]",
        amber: "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-900/40 dark:text-amber-200",
        jade: "border-jade-200 bg-jade-50 text-jade-700 dark:border-jade-700 dark:bg-jade-700/25 dark:text-jade-200",
        rust: "border-rust-200 bg-rust-50 text-rust-700 dark:border-rust-600 dark:bg-rust-600/25 dark:text-rust-100",
        ink: "border-ink-800 bg-ink-900 text-ink-50 dark:border-ink-700 dark:bg-ink-800 dark:text-ink-100",
      },
      size: {
        sm: "px-2 py-0.5 text-[11px]",
        md: "px-2.5 py-1 text-xs",
      },
    },
    defaultVariants: { tone: "neutral", size: "sm" },
  },
);

export interface BadgeProps extends VariantProps<typeof badgeStyles> {
  children: ReactNode;
  className?: string;
  mono?: boolean;
}

export function Badge({ children, tone, size, className, mono }: BadgeProps) {
  return (
    <span className={cn(badgeStyles({ tone, size }), mono && "font-mono tracking-tight", className)}>{children}</span>
  );
}

const RISK_TONE = {
  low: "jade",
  moderate: "amber",
  high: "rust",
  critical: "rust",
} as const;

export function RiskBadge({ tier }: { tier: "low" | "moderate" | "high" | "critical" }) {
  return (
    <Badge tone={RISK_TONE[tier]} size="md">
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      {tier.charAt(0).toUpperCase() + tier.slice(1)} risk
    </Badge>
  );
}

export { badgeStyles };
