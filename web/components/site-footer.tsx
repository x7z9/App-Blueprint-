import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-[color:var(--border)] bg-[color:var(--surface-sunken)]">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-3">
        <div>
          <p className="text-sm font-semibold">Blueprint AI</p>
          <p className="mt-2 max-w-xs text-sm text-[color:var(--text-muted)]">
            Validated engineering packages for web and mobile products. Deterministic, cross-referenced, and honest about what it cannot prove.
          </p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[color:var(--text-subtle)]">Product</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="text-[color:var(--text-muted)] hover:text-[color:var(--text)]" href="/wizard">Build a blueprint</Link></li>
            <li><Link className="text-[color:var(--text-muted)] hover:text-[color:var(--text)]" href="/library">Category library</Link></li>
            <li><Link className="text-[color:var(--text-muted)] hover:text-[color:var(--text)]" href="/method">How generation works</Link></li>
            <li><Link className="text-[color:var(--text-muted)] hover:text-[color:var(--text)]" href="/blueprints">Recent blueprints</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[color:var(--text-subtle)]">Trust</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li><Link className="text-[color:var(--text-muted)] hover:text-[color:var(--text)]" href="/security">Security model</Link></li>
            <li><a className="text-[color:var(--text-muted)] hover:text-[color:var(--text)]" href="/api/health">Service health</a></li>
          </ul>
          <p className="mt-6 text-xs text-[color:var(--text-subtle)]">
            Generated packages are plans, not certifications. Compliance sections identify duties to verify with counsel.
          </p>
        </div>
      </div>
      <div className="border-t border-[color:var(--border)] px-4 py-5 text-center text-xs text-[color:var(--text-subtle)] sm:px-6">
        © {new Date().getFullYear()} Blueprint AI. Built with Next.js, strict TypeScript, and a deterministic generator.
      </div>
    </footer>
  );
}
