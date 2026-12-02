import type { Metadata } from "next";
import { CheckCircle2, CircleSlash, FileStack, GitCompareArrows, ShieldCheck, Sigma } from "lucide-react";
import { ArchitectureDiagram } from "@/components/architecture-diagram";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "How generation works",
  description: "The deterministic pipeline, the risk model, and the honest boundaries of what a generated package proves.",
};

const STAGES = [
  { step: "01", title: "Intake is normalised", body: "Every field is trimmed, unicode-normalised, length-capped, and coerced to a closed set of values. Unknown keys are dropped, not passed through." },
  { step: "02", title: "Contradictions are caught", body: "Regulated data without a regime, marketplace payouts without tenancy, healthcare without sensitivity — these are rejected before generation, not discovered later." },
  { step: "03", title: "Risk is scored transparently", body: "Category, sensitivity, regimes, money movement, tenancy, identity, scale, and surfaces contribute visible points. The total selects the ASVS assurance level." },
  { step: "04", title: "Requirements are derived", body: "Category roles, journeys, edge cases, and intake answers become numbered requirements with sources and acceptance criteria." },
  { step: "05", title: "Documents are assembled", body: "Each document is composed from the same context object, so a change to a requirement propagates instead of drifting." },
  { step: "06", title: "Traceability is computed", body: "Requirements without a test are marked as gaps. The package reports its own coverage rather than claiming completeness." },
];

export default function MethodPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-amber-600 dark:text-amber-300">Method</p>
      <h1 className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">
        No model in the critical path. The package is code, not a completion.
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[color:var(--text-muted)]">
        Most “AI documentation generators” send your requirements to a language model and hope. This one composes
        documents from an authored domain model, which makes the output deterministic, diffable, reproducible in CI, and
        free of invented requirements.
      </p>

      <div className="surface-card mt-8 overflow-hidden p-4 sm:p-6">
        <ArchitectureDiagram className="h-auto w-full" />
      </div>

      <div className="mt-10 grid gap-3 sm:grid-cols-2">
        {STAGES.map((stage) => (
          <Card key={stage.step} className="flex gap-3">
            <span className="font-mono text-sm font-semibold text-amber-600 dark:text-amber-300">{stage.step}</span>
            <div>
              <p className="text-sm font-semibold">{stage.title}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-[color:var(--text-muted)]">{stage.body}</p>
            </div>
          </Card>
        ))}
      </div>

      <section className="mt-14" aria-labelledby="guarantees">
        <h2 id="guarantees" className="text-xl font-semibold tracking-tight">What the guarantees actually are</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <Card>
            <p className="flex items-center gap-2 text-sm font-semibold text-jade-700 dark:text-jade-200">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Guaranteed
            </p>
            <ul className="mt-3 space-y-2 text-[13px] text-[color:var(--text-muted)]">
              {[
                "Identical intake and timestamp produce byte-identical output.",
                "Every must-have requirement appears in the traceability matrix.",
                "No document references a control, entity, or screen that does not exist in the package.",
                "Skipped documents are listed with a reason, never silently dropped.",
                "Generation is offline and synchronous: no third-party call can fail mid-package.",
              ].map((item) => (
                <li key={item} className="flex gap-2"><CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-jade-600 dark:text-jade-400" aria-hidden="true" />{item}</li>
              ))}
            </ul>
          </Card>
          <Card>
            <p className="flex items-center gap-2 text-sm font-semibold text-rust-600 dark:text-rust-200">
              <CircleSlash className="h-4 w-4" aria-hidden="true" /> Not guaranteed
            </p>
            <ul className="mt-3 space-y-2 text-[13px] text-[color:var(--text-muted)]">
              {[
                "That the built system implements any of it correctly.",
                "Regulatory compliance — sections flag duties, they do not discharge them.",
                "Security — a checklist entry is a claim until verified with evidence.",
                "Effort accuracy — the estimate is a planning range, not a commitment.",
                "That your category model fits perfectly; discovery should refine it.",
              ].map((item) => (
                <li key={item} className="flex gap-2"><CircleSlash className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rust-500" aria-hidden="true" />{item}</li>
              ))}
            </ul>
          </Card>
        </div>
      </section>

      <section className="mt-14" aria-labelledby="risk-model">
        <h2 id="risk-model" className="text-xl font-semibold tracking-tight">The risk model</h2>
        <p className="mt-2 max-w-2xl text-sm text-[color:var(--text-muted)]">
          Risk is a planning heuristic that selects control depth. It is deliberately simple and inspectable.
        </p>
        <div className="mt-5 overflow-hidden rounded-lg border border-[color:var(--border)]">
          <table className="w-full text-left text-[13px]">
            <caption className="sr-only">Risk scoring drivers and their point ranges</caption>
            <thead className="bg-[color:var(--surface-sunken)]">
              <tr>
                <th scope="col" className="px-4 py-2 font-semibold">Driver</th>
                <th scope="col" className="px-4 py-2 font-semibold">Range</th>
                <th scope="col" className="px-4 py-2 font-semibold">Why it matters</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--border)]">
              {[
                ["Category", "0-25", "Money, health, and third-party funds carry inherent risk."],
                ["Data sensitivity", "0-30", "Regulated data multiplies breach impact and legal duties."],
                ["Regulatory scope", "0-18", "Each regime adds evidence and audit obligations."],
                ["Money movement", "0-16", "Payments demand idempotency, reconciliation, and PCI scope control."],
                ["Tenancy", "2-12", "Multi-tenancy makes isolation bugs catastrophic."],
                ["Identity", "0-8", "SSO and federation widen the authentication surface."],
                ["Scale", "0-14", "Availability expectations rise with scale."],
                ["Surfaces", "0-5", "Two clients double the release and test matrix."],
              ].map(([driver, range, why]) => (
                <tr key={driver}>
                  <td className="px-4 py-2 font-medium">{driver}</td>
                  <td className="px-4 py-2 font-mono text-[12px] text-[color:var(--text-muted)]">{range}</td>
                  <td className="px-4 py-2 text-[color:var(--text-muted)]">{why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-4 grid gap-2 sm:grid-cols-4">
          {[
            { tier: "Low", range: "0-29", asvs: "L1" },
            { tier: "Moderate", range: "30-49", asvs: "L2" },
            { tier: "High", range: "50-69", asvs: "L3" },
            { tier: "Critical", range: "70-100", asvs: "L3+" },
          ].map((t) => (
            <div key={t.tier} className="rounded-md border border-[color:var(--border)] bg-[color:var(--surface-sunken)] p-3">
              <p className="text-[12px] font-semibold">{t.tier}</p>
              <p className="mt-0.5 font-mono text-[11px] text-[color:var(--text-muted)]">{t.range} · ASVS {t.asvs}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14" aria-labelledby="standards">
        <h2 id="standards" className="text-xl font-semibold tracking-tight">Standards referenced</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {[
            { icon: ShieldCheck, title: "OWASP ASVS 5.0.0 + Top 10 2025", body: "Control selection is mapped to ASVS chapters by assurance level. References are versioned so they can be re-checked." },
            { icon: Sigma, title: "WCAG 2.2 AA", body: "Accessibility is a measurable NFR with axe-core gates and manual keyboard/screen-reader passes." },
            { icon: FileStack, title: "OpenAPI 3.1", body: "API contracts are machine-readable and validated for schema conformance in CI." },
            { icon: GitCompareArrows, title: "SLSA build levels", body: "Supply-chain guidance covers pinned dependencies, SBOMs, and provenance for releases." },
          ].map((s) => (
            <div key={s.title} className="flex gap-3 rounded-lg border border-[color:var(--border)] p-4">
              <s.icon className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-300" aria-hidden="true" />
              <div>
                <p className="text-[13px] font-semibold">{s.title}</p>
                <p className="mt-1 text-[12.5px] text-[color:var(--text-muted)]">{s.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-14 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-sunken)] p-6">
        <div>
          <p className="text-lg font-semibold tracking-tight">See it on your own product.</p>
          <p className="mt-1 text-sm text-[color:var(--text-muted)]">Eight steps, no account, export in one click.</p>
        </div>
        <Button href="/wizard" variant="accent" size="lg">Build a blueprint</Button>
      </div>
    </div>
  );
}
