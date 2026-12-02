import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { categories, getCategory } from "@/lib/domain/categories";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function generateStaticParams(): { categoryId: string }[] {
  return categories.map((c) => ({ categoryId: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ categoryId: string }> }): Promise<Metadata> {
  const { categoryId } = await params;
  const category = getCategory(categoryId);
  if (!category) return { title: "Category not found" };
  return { title: category.name, description: category.summary };
}

export default async function CategoryPage({ params }: { params: Promise<{ categoryId: string }> }) {
  const { categoryId } = await params;
  const category = getCategory(categoryId);
  if (!category) notFound();
  const index = categories.findIndex((c) => c.id === category.id);
  const next = categories[(index + 1) % categories.length] ?? categories[0]!;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <Link href="/library" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[color:var(--text-muted)] hover:text-[color:var(--text)]">
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Library
      </Link>

      <header className="mt-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Badge tone="ink" mono>{category.group}</Badge>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight">{category.name}</h1>
          <p className="mt-1 text-sm font-medium text-amber-600 dark:text-amber-300">{category.tagline}</p>
        </div>
        <Button href={`/wizard?category=${category.id}`} variant="accent">
          Build with this category <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Button>
      </header>

      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[color:var(--text-muted)]">{category.summary}</p>
      <p className="mt-2 text-[12px] text-[color:var(--text-subtle)]">Typical scale: {category.typicalScale}</p>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="text-sm font-semibold">Roles and permissions</h2>
          <ul className="mt-3 space-y-2">
            {category.roles.map((role) => (
              <li key={role.id} className="rounded-md border border-[color:var(--border)] bg-[color:var(--surface-sunken)] p-2.5">
                <p className="text-[13px] font-medium">{role.name}{role.staff ? <span className="ml-1.5 text-[10px] font-normal uppercase tracking-wider text-[color:var(--text-subtle)]">staff</span> : null}</p>
                <p className="text-[11.5px] text-[color:var(--text-muted)]">{role.description}</p>
                <p className="mt-1 font-mono text-[10.5px] text-[color:var(--text-subtle)]">{role.permissions.slice(0, 3).join(" · ")}{role.permissions.length > 3 ? " …" : ""}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold">Core journeys</h2>
          <ul className="mt-3 space-y-2">
            {category.journeys.map((journey) => (
              <li key={journey.id} className="rounded-md border border-[color:var(--border)] p-2.5">
                <p className="text-[13px] font-medium">{journey.name}</p>
                <p className="text-[11.5px] text-[color:var(--text-muted)]">{journey.goal}</p>
                <p className="mt-1 text-[10.5px] text-[color:var(--text-subtle)]">{journey.steps.length} steps</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold">Data entities</h2>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {category.entities.map((entity) => (
              <Badge key={entity.id} tone="neutral" mono>{entity.name}</Badge>
            ))}
          </div>
          <h3 className="mt-4 text-[12px] font-semibold">Screens</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {category.screens.map((screen) => (
              <Badge key={screen.id} tone="amber">{screen.name}</Badge>
            ))}
          </div>
        </Card>

        <Card>
          <h2 className="text-sm font-semibold">Threats in the default register</h2>
          <ul className="mt-3 space-y-1.5">
            {category.threats.slice(0, 6).map((threat) => (
              <li key={threat.id} className="flex items-start justify-between gap-2 text-[12px]">
                <span className="text-[color:var(--text-muted)]">{threat.stride}</span>
                <span className="font-mono text-[11px] text-[color:var(--text-subtle)]">{threat.severity}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[11.5px] text-[color:var(--text-subtle)]">
            {category.threats.length} threats total. Risk scoring adds category-specific controls on top.
          </p>
        </Card>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-sunken)] p-4">
        <p className="text-[13px] text-[color:var(--text-muted)]">
          Next category: <Link href={`/library/${next.id}`} className="font-medium text-[color:var(--text)] underline decoration-amber-400 underline-offset-2">{next.name}</Link>
        </p>
        <Button href={`/wizard?category=${category.id}`} size="sm" variant="secondary">
          Generate this blueprint
        </Button>
      </div>
    </div>
  );
}
