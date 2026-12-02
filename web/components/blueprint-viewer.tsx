"use client";

import { useMemo, useState } from "react";
import { Check, Copy, Download, FileJson, Search, TriangleAlert } from "lucide-react";
import type { Blueprint, GeneratedDoc } from "@/lib/domain/types";
import { cn } from "@/lib/ui/cn";
import { Badge, RiskBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MarkdownView } from "@/components/markdown-view";
import { IS_STATIC } from "@/lib/deployment";
import { downloadBlueprintJson, downloadBlueprintZip } from "@/lib/export/download";

const AUDIENCE_ORDER = ["stakeholder", "engineer", "security", "operations", "contributor"] as const;

export function BlueprintViewer({ blueprint, shareId }: { blueprint: Blueprint; shareId: string }) {
  const [activeId, setActiveId] = useState(blueprint.docs[1]?.id ?? blueprint.docs[0]?.id ?? "");
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  const active = blueprint.docs.find((d) => d.id === activeId) ?? blueprint.docs[0];

  const grouped = useMemo(() => {
    const filtered = blueprint.docs.filter((doc) =>
      query.trim() === "" || `${doc.title} ${doc.purpose}`.toLowerCase().includes(query.toLowerCase()),
    );
    return AUDIENCE_ORDER.map((audience) => ({
      audience,
      docs: filtered.filter((d) => d.audience === audience),
    })).filter((g) => g.docs.length > 0);
  }, [blueprint.docs, query]);

  async function copyDoc(doc: GeneratedDoc): Promise<void> {
    try {
      await navigator.clipboard.writeText(doc.markdown);
      setCopied(doc.id);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      setCopied(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="surface-card mb-6 p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="ink" mono>{blueprint.category.name}</Badge>
              <RiskBadge tier={blueprint.summary.riskTier} />
              <Badge tone="neutral" mono>ASVS {blueprint.summary.asvsLevel}</Badge>
              <Badge tone="neutral" mono>{blueprint.summary.complexity}</Badge>
            </div>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">{blueprint.intake.productName}</h1>
            <p className="mt-1 max-w-2xl text-sm text-[color:var(--text-muted)]">{blueprint.intake.oneLiner}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {IS_STATIC ? (
              <>
                <Button onClick={() => downloadBlueprintZip(blueprint)} variant="accent" size="sm">
                  <Download className="h-3.5 w-3.5" aria-hidden="true" /> Package (.zip)
                </Button>
                <Button onClick={() => downloadBlueprintJson(blueprint)} variant="secondary" size="sm">
                  <FileJson className="h-3.5 w-3.5" aria-hidden="true" /> JSON
                </Button>
              </>
            ) : (
              <>
                <Button href={`/api/blueprints/${shareId}/export?format=zip`} variant="accent" size="sm">
                  <Download className="h-3.5 w-3.5" aria-hidden="true" /> Package (.zip)
                </Button>
                <Button href={`/api/blueprints/${shareId}/export?format=json`} variant="secondary" size="sm">
                  <FileJson className="h-3.5 w-3.5" aria-hidden="true" /> JSON
                </Button>
              </>
            )}
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-4 border-t border-[color:var(--border)] pt-4 sm:grid-cols-5">
          {[
            ["Documents", String(blueprint.summary.documentCount)],
            ["Requirements", String(blueprint.summary.requirementCount)],
            ["Controls", String(blueprint.summary.securityControlCount)],
            ["Traceability", `${blueprint.summary.coveragePercent}%`],
            ["Estimate", `${blueprint.summary.estimatedWeeks.min}-${blueprint.summary.estimatedWeeks.max} wk`],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-[color:var(--text-subtle)]">{label}</dt>
              <dd className="mt-0.5 text-lg font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      {blueprint.gaps.filter((g) => g.severity === "critical" || g.severity === "high").length > 0 ? (
        <div className="mb-6 rounded-md border border-amber-300 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-900/25">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-100">
            <TriangleAlert className="h-4 w-4" aria-hidden="true" /> Read before you build
          </p>
          <ul className="mt-2 space-y-1 text-[13px] text-amber-800 dark:text-amber-100/90">
            {blueprint.gaps
              .filter((g) => g.severity === "critical" || g.severity === "high")
              .slice(0, 3)
              .map((g) => (
                <li key={g.id}>· {g.summary}</li>
              ))}
          </ul>
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        {/* Document nav */}
        <nav aria-label="Documents" className="lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:self-start lg:overflow-y-auto">
          <div className="relative mb-3">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[color:var(--text-subtle)]" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter documents"
              aria-label="Filter documents"
              className="h-9 w-full rounded-md border border-[color:var(--border)] bg-[color:var(--surface-raised)] pl-8 pr-3 text-[13px] outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/25"
            />
          </div>
          <div className="space-y-4">
            {grouped.map((group) => (
              <div key={group.audience}>
                <p className="mb-1.5 px-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--text-subtle)]">
                  {group.audience}
                </p>
                <ul className="space-y-0.5">
                  {group.docs.map((doc) => (
                    <li key={doc.id}>
                      <button
                        type="button"
                        onClick={() => setActiveId(doc.id)}
                        aria-current={doc.id === active?.id ? "page" : undefined}
                        className={cn(
                          "w-full rounded-md px-2 py-1.5 text-left text-[13px] transition-colors",
                          doc.id === active?.id
                            ? "bg-ink-900 font-medium text-ink-50 dark:bg-amber-400 dark:text-ink-950"
                            : "text-[color:var(--text-muted)] hover:bg-[color:var(--surface-sunken)] hover:text-[color:var(--text)]",
                        )}
                      >
                        {doc.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            {grouped.length === 0 ? (
              <p className="px-1 text-[13px] text-[color:var(--text-subtle)]">No documents match “{query}”.</p>
            ) : null}
          </div>

          {blueprint.skipped.length > 0 ? (
            <div className="mt-6 rounded-md border border-dashed border-[color:var(--border-strong)] p-3">
              <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--text-subtle)]">Deliberately skipped</p>
              <ul className="mt-1.5 space-y-1 text-[11.5px] text-[color:var(--text-muted)]">
                {blueprint.skipped.map((s) => (
                  <li key={s.id}>· {s.title}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </nav>

        {/* Document body */}
        <article className="surface-card min-w-0 p-6 sm:p-8" aria-live="polite">
          {active ? (
            <>
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-[color:var(--border)] pb-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-wider text-[color:var(--text-subtle)]">{active.id}</p>
                  <h2 className="mt-1 text-lg font-semibold tracking-tight">{active.title}</h2>
                  <p className="mt-1 max-w-2xl text-[13px] text-[color:var(--text-muted)]">{active.rationale}</p>
                </div>
                <div className="flex gap-1.5">
                  <Button variant="ghost" size="icon" onClick={() => copyDoc(active)} aria-label="Copy document as Markdown">
                    {copied === active.id ? <Check className="h-4 w-4 text-jade-600" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
                  </Button>
                </div>
              </div>

              {active.dependsOn.length > 0 ? (
                <p className="mb-4 text-[11.5px] text-[color:var(--text-subtle)]">
                  Read first: {active.dependsOn.map((id) => blueprint.docs.find((d) => d.id === id)?.title ?? id).join(", ")}
                </p>
              ) : null}

              <MarkdownView content={active.markdown} />
            </>
          ) : (
            <p className="text-sm text-[color:var(--text-muted)]">This blueprint has no documents.</p>
          )}
        </article>
      </div>
    </div>
  );
}
