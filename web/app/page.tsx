import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  FileCode2,
  FileStack,
  GitBranch,
  KeyRound,
  Layers,
  ListChecks,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { categories } from "@/lib/domain/categories";
import { WIZARD_FIELDS } from "@/lib/domain/wizard";
import { documentCount } from "@/lib/generator";
import { ArchitectureDiagram } from "@/components/architecture-diagram";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const OUTCOMES = [
  { icon: ListChecks, title: "Requirements that trace to tests", body: "Every must-have requirement is numbered, sourced, and mapped to an acceptance test in the traceability matrix." },
  { icon: ShieldCheck, title: "Security scaled to real risk", body: "A transparent risk score selects OWASP ASVS L1-L3 depth and emits controls with the evidence each one needs." },
  { icon: FileCode2, title: "Contracts, not prose", body: "OpenAPI 3.1, typed data models with constraints, and ER diagrams that survive contact with implementation." },
  { icon: GitBranch, title: "Phased agent prompts", body: "Nine independently verifiable phases. No single mega-prompt, no placeholder features shipped as working." },
];

const DOCS = [
  "Project brief", "PRD", "Functional requirements", "Non-functional requirements", "Personas", "User journeys",
  "Sitemap", "Screen inventory", "User stories", "Business rules", "Permission matrix", "Frontend architecture",
  "Backend architecture", "Data model + ERD", "API contract", "Auth and sessions", "Threat model",
  "Security controls", "Security checklist", "Audit logging", "Privacy assessment", "Testing strategy",
  "Deployment", "Observability", "Maintenance", "Roadmap", "Risk register", "Coding prompts", "AGENTS.md",
  "Traceability", "Manifest",
];

const HONESTY = [
  { icon: BadgeCheck, title: "What it does", body: "Produces a complete, internally consistent plan in seconds, from a deterministic generator you can diff and review." },
  { icon: TriangleAlert, title: "What it cannot do", body: "It cannot prove your built system is secure or compliant. Every control is a claim until a test or audit verifies it." },
];

export default function HomePage() {
  const totalScreens = categories.reduce((sum, c) => sum + c.screens.length, 0);
  const totalThreats = categories.reduce((sum, c) => sum + c.threats.length, 0);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[color:var(--border)]">
        <div className="grid-paper pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div className="animate-in-up">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[color:var(--border)] bg-[color:var(--surface-raised)] px-3 py-1 text-xs font-medium text-[color:var(--text-muted)]">
              <Sparkles className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              Deterministic generation · no prompt roulette
            </div>
            <h1 className="text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl lg:text-[3.4rem]">
              Ship the <span className="relative whitespace-nowrap">engineering plan
                <svg className="absolute -bottom-1 left-0 h-2 w-full text-amber-400" viewBox="0 0 200 8" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M0 5 Q 50 0, 100 4 T 200 3" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              </span> before the code.
            </h1>
            <p className="mt-6 max-w-xl text-pretty text-[15px] leading-relaxed text-[color:var(--text-muted)] sm:text-base">
              Blueprint AI turns a {WIZARD_FIELDS.length}-question intake into a cross-referenced package: requirements, architecture,
              data model, API contract, threat model, security controls, test plan, and staged coding prompts — each linked
              to the others, each tied to a risk score.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Button href="/wizard" size="lg" variant="accent">
                Build a blueprint
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Button>
              <Button href="/library" size="lg" variant="secondary">
                Browse {categories.length} categories
              </Button>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-6 border-t border-[color:var(--border)] pt-6">
              {[
                { label: "Categories", value: categories.length },
                { label: "Screens modelled", value: totalScreens },
                { label: "Threats catalogued", value: totalThreats },
              ].map((s) => (
                <div key={s.label}>
                  <dt className="text-xs font-medium uppercase tracking-wider text-[color:var(--text-subtle)]">{s.label}</dt>
                  <dd className="mt-1 text-2xl font-semibold tabular-nums">{s.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="animate-in-up [animation-delay:120ms]">
            <div className="surface-card overflow-hidden">
              <div className="flex items-center justify-between border-b border-[color:var(--border)] bg-[color:var(--surface-sunken)] px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-rust-500/70" />
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                  <span className="h-2 w-2 rounded-full bg-jade-400" />
                </div>
                <span className="font-mono text-[11px] text-[color:var(--text-subtle)]">blueprint.manifest</span>
              </div>
              <div className="space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[color:var(--text-subtle)]">output</span>
                  <Badge tone="jade">{documentCount} documents</Badge>
                </div>
                <ul className="grid grid-cols-2 gap-x-4 gap-y-1.5 font-mono text-[11.5px] text-[color:var(--text-muted)]">
                  {["requirements", "architecture", "data-model", "openapi", "threat-model", "controls", "test-plan", "phases"].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <span className="h-1 w-1 rounded-full bg-amber-400" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
                <div className="hairline my-1" />
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-md border border-[color:var(--border)] bg-[color:var(--surface-sunken)] p-3">
                    <p className="text-[10px] uppercase tracking-wider text-[color:var(--text-subtle)]">Risk</p>
                    <p className="mt-1 text-lg font-semibold text-amber-600 dark:text-amber-300">42 / 100</p>
                    <p className="text-[11px] text-[color:var(--text-muted)]">Moderate · ASVS L2</p>
                  </div>
                  <div className="rounded-md border border-[color:var(--border)] bg-[color:var(--surface-sunken)] p-3">
                    <p className="text-[10px] uppercase tracking-wider text-[color:var(--text-subtle)]">Traceability</p>
                    <p className="mt-1 text-lg font-semibold text-jade-600 dark:text-jade-400">100%</p>
                    <p className="text-[11px] text-[color:var(--text-muted)]">24 requirements</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Pipeline */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="mb-8 flex flex-col gap-2">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-600 dark:text-amber-300">The pipeline</p>
          <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Intake in, verified plan out</h2>
          <p className="max-w-2xl text-sm text-[color:var(--text-muted)]">
            Generation is synchronous and deterministic. The same answers always produce the same package, so you can
            review it in a diff, reproduce it in CI, and trust that nothing was hallucinated behind your back.
          </p>
        </div>
        <div className="surface-card overflow-hidden p-4 sm:p-6">
          <ArchitectureDiagram className="h-auto w-full" />
        </div>
      </section>

      {/* Outcomes */}
      <section className="border-y border-[color:var(--border)] bg-[color:var(--surface-sunken)]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-600 dark:text-amber-300">Why it holds up</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Design decisions, not document templates</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {OUTCOMES.map((o) => (
              <Card key={o.title} className="flex flex-col gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-md border border-[color:var(--border)] bg-[color:var(--surface-sunken)] text-amber-600 dark:text-amber-300">
                  <o.icon className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <h3 className="text-sm font-semibold">{o.title}</h3>
                <p className="text-[13px] leading-relaxed text-[color:var(--text-muted)]">{o.body}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Document set */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-600 dark:text-amber-300">The package</p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Up to {documentCount} interlocking documents</h2>
            <p className="mt-3 text-sm leading-relaxed text-[color:var(--text-muted)]">
              Not every project needs every document. The generator emits what applies and lists what it deliberately
              skipped, with the reason — so a gap is a decision you can see, not a file you forgot.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              <Badge tone="amber" size="md"><FileStack className="h-3 w-3" aria-hidden="true" /> Markdown</Badge>
              <Badge tone="neutral" size="md"><FileCode2 className="h-3 w-3" aria-hidden="true" /> OpenAPI 3.1</Badge>
              <Badge tone="neutral" size="md">CSV matrices</Badge>
              <Badge tone="neutral" size="md">ZIP package</Badge>
            </div>
            <div className="mt-8 flex flex-col gap-3">
              {HONESTY.map((h) => (
                <div key={h.title} className="flex gap-3 rounded-md border border-[color:var(--border)] bg-[color:var(--surface-raised)] p-3">
                  <h.icon className="mt-0.5 h-4 w-4 shrink-0 text-[color:var(--text-subtle)]" aria-hidden="true" />
                  <div>
                    <p className="text-[13px] font-semibold">{h.title}</p>
                    <p className="mt-0.5 text-[13px] text-[color:var(--text-muted)]">{h.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="surface-card p-6">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[color:var(--text-subtle)]">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" /> Contents
            </div>
            <ul className="mt-4 grid grid-cols-1 gap-x-6 gap-y-1.5 text-[13px] text-[color:var(--text-muted)] sm:grid-cols-2">
              {DOCS.map((doc) => (
                <li key={doc} className="flex items-baseline gap-2">
                  <span className="h-1 w-1 shrink-0 rounded-full bg-[color:var(--border-strong)]" aria-hidden="true" />
                  {doc}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="border-t border-[color:var(--border)] bg-[color:var(--surface-sunken)]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-600 dark:text-amber-300">Category library</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">Every category is a model, not a label</h2>
              <p className="mt-2 max-w-xl text-sm text-[color:var(--text-muted)]">
                Roles, journeys, entities, screens, threats, and metrics are authored per category — not recycled boilerplate.
              </p>
            </div>
            <Button href="/library" variant="secondary">View the library<ArrowRight className="h-4 w-4" aria-hidden="true" /></Button>
          </div>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {categories.slice(0, 9).map((c) => (
              <Link
                key={c.id}
                href={`/library/${c.id}`}
                className="group surface-card flex flex-col gap-2 p-4 transition-shadow hover:shadow-[var(--shadow-lift)]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium uppercase tracking-wider text-[color:var(--text-subtle)]">{c.group}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-[color:var(--text-subtle)] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </div>
                <h3 className="text-sm font-semibold">{c.name}</h3>
                <p className="text-[12.5px] leading-relaxed text-[color:var(--text-muted)]">{c.tagline}</p>
                <p className="mt-auto pt-2 font-mono text-[11px] text-[color:var(--text-subtle)]">
                  {c.roles.length} roles · {c.screens.length} screens · {c.threats.length} threats
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Trust strip */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: KeyRound, title: "No accounts required", body: "There is no login to leak. Share links are 164-bit capability tokens, not guessable ids." },
            { icon: ScanSearch, title: "Strict by default", body: "Nonce-based CSP with no inline scripts, schemas at every boundary, and rate limits on every expensive route." },
            { icon: Boxes, title: "Yours to keep", body: "Export a ZIP with Markdown, OpenAPI, CSV matrices, and JSON. No lock-in, no proprietary format." },
          ].map((t) => (
            <div key={t.title} className="flex gap-3">
              <t.icon className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold">{t.title}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-[color:var(--text-muted)]">{t.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-6xl px-4 pb-4 sm:px-6">
        <div className="relative overflow-hidden rounded-xl border border-ink-800 bg-ink-950 px-6 py-12 text-ink-50 sm:px-12">
          <div className="grid-paper pointer-events-none absolute inset-0 opacity-20" aria-hidden="true" />
          <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Start with the risk, not the colour palette.</h2>
              <p className="mt-2 max-w-lg text-sm text-ink-300">
                {WIZARD_FIELDS.length} questions. A complete package in under a second. Review the risk drivers before you approve the build.
              </p>
            </div>
            <Button href="/wizard" size="lg" variant="accent" className="shrink-0">
              Build my blueprint
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
