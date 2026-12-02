import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { categoryGroups } from "@/lib/domain/categories";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Category library",
  description: "Fifteen authored application categories with their own roles, journeys, entities, screens, and threat registers.",
};

export default function LibraryPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-amber-600 dark:text-amber-300">Category library</p>
      <h1 className="mt-2 max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
        Each category is an authored model, not a template placeholder.
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[color:var(--text-muted)]">
        Roles drive the permission matrix. Journeys drive the requirement set. Entities drive the data model and ERD.
        Threats drive the control selection. Nothing is recycled between categories without a reason.
      </p>

      <div className="mt-10 space-y-10">
        {categoryGroups.map((group) => (
          <section key={group.group} aria-labelledby={`group-${group.group}`}>
            <h2 id={`group-${group.group}`} className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[color:var(--text-subtle)]">
              {group.group}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {group.items.map((category) => (
                <Link
                  key={category.id}
                  href={`/library/${category.id}`}
                  className="group surface-card flex flex-col gap-2 p-4 transition-shadow hover:shadow-[var(--shadow-lift)]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold">{category.name}</h3>
                    <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--text-subtle)] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-[color:var(--text-muted)]">{category.tagline}</p>
                  <div className="mt-auto flex flex-wrap gap-1 pt-2">
                    <Badge tone="neutral">{category.roles.length} roles</Badge>
                    <Badge tone="neutral">{category.entities.length} entities</Badge>
                    <Badge tone="neutral">{category.threats.length} threats</Badge>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
