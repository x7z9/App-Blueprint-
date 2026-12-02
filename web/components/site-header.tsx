import Link from "next/link";
import { Boxes } from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";

const NAV = [
  { href: "/wizard", label: "Build a blueprint" },
  { href: "/library", label: "Categories" },
  { href: "/blueprints", label: "Recent" },
  { href: "/method", label: "Method" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[color:var(--border)] bg-[color:var(--surface)]/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="group flex items-center gap-2.5" aria-label="Blueprint AI home">
          <span className="grid h-7 w-7 place-items-center rounded-[6px] bg-ink-900 text-amber-300 dark:bg-amber-400 dark:text-ink-950">
            <Boxes className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-[13px] font-semibold tracking-tight">Blueprint AI</span>
            <span className="mt-0.5 text-[10px] uppercase tracking-[0.14em] text-[color:var(--text-subtle)]">engineering packages</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-md px-3 py-1.5 text-[13px] font-medium text-[color:var(--text-muted)] transition-colors hover:bg-[color:var(--surface-sunken)] hover:text-[color:var(--text)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button href="/wizard" size="sm" variant="accent" className="hidden sm:inline-flex">
            Start
          </Button>
        </div>
      </div>
    </header>
  );
}
