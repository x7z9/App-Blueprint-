import { cva, type VariantProps } from "class-variance-authority";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/ui/cn";

/**
 * Button primitive.
 *
 * Either a `<button>`, a Next `<Link>`, or an external `<a>`. Loading state
 * keeps the label readable and sets aria-busy rather than replacing content
 * with a spinner.
 */

const buttonStyles = cva(
  [
    "inline-flex items-center justify-center gap-2 font-medium",
    "transition-[background-color,border-color,color,box-shadow,transform] duration-150",
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500",
    "disabled:cursor-not-allowed disabled:opacity-55",
    "select-none whitespace-nowrap",
  ].join(" "),
  {
    variants: {
      variant: {
        primary:
          "bg-ink-900 text-ink-50 hover:bg-ink-800 active:translate-y-px dark:bg-amber-400 dark:text-ink-950 dark:hover:bg-amber-300",
        accent:
          "bg-amber-400 text-ink-950 hover:bg-amber-300 active:translate-y-px shadow-[0_1px_0_0_rgba(255,255,255,0.25)_inset]",
        secondary:
          "bg-transparent text-[color:var(--text)] border border-[color:var(--border-strong)] hover:border-[color:var(--text-subtle)] hover:bg-[color:var(--surface-sunken)]",
        ghost: "bg-transparent text-[color:var(--text-muted)] hover:text-[color:var(--text)] hover:bg-[color:var(--surface-sunken)]",
        danger: "bg-rust-600 text-white hover:bg-rust-500",
      },
      size: {
        sm: "h-8 px-3 text-[13px] rounded-md",
        md: "h-10 px-4 text-sm rounded-md",
        lg: "h-12 px-6 text-[15px] rounded-lg",
        icon: "h-9 w-9 rounded-md",
      },
    },
    defaultVariants: { variant: "primary", size: "md" },
  },
);

type Styles = VariantProps<typeof buttonStyles>;

interface BaseProps extends Styles {
  className?: string;
  children: ReactNode;
  loading?: boolean;
}

type ButtonProps = BaseProps &
  (
    | ({ href?: undefined } & Omit<ComponentProps<"button">, "className" | "children">)
    | ({ href: string; external?: boolean } & Omit<ComponentProps<"a">, "className" | "children" | "href">)
  );

export function Button(props: ButtonProps) {
  const { className, children, variant, size, loading, ...rest } = props;
  const classes = cn(buttonStyles({ variant, size }), className);

  if ("href" in props && typeof props.href === "string") {
    const { href, external, ...anchorRest } = rest as { href: string; external?: boolean } & Record<string, unknown>;
    if (external) {
      return (
        <a href={href} className={classes} rel="noopener noreferrer" target="_blank" {...(anchorRest as ComponentProps<"a">)}>
          {children}
        </a>
      );
    }
    return (
      <Link href={href} className={classes} {...(anchorRest as Omit<ComponentProps<typeof Link>, "className" | "href">)}>
        {children}
      </Link>
    );
  }

  const buttonRest = rest as ComponentProps<"button">;
  return (
    <button
      className={classes}
      aria-busy={loading || undefined}
      disabled={buttonRest.disabled || loading}
      {...buttonRest}
    >
      {loading ? (
        <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden="true" />
      ) : null}
      {children}
    </button>
  );
}

export { buttonStyles };
