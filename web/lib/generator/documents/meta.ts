import type { Blueprint } from "@/lib/domain/types";
import { table } from "@/lib/generator/markdown";

/** Manifest, requirement traceability, README, and changes-summary documents. */

export function manifestMarkdown(blueprint: Blueprint): string {
  return [
    "# Package manifest",
    "",
    `**Project:** ${blueprint.intake.productName}`,
    `**Generated:** ${blueprint.createdAt}`,
    `**Generator:** blueprint-ai ${blueprint.generatorVersion} (schema ${blueprint.schemaVersion})`,
    `**Blueprint id:** \`${blueprint.id}\``,
    "",
    `This package contains ${blueprint.docs.length} documents and ${blueprint.skipped.length} documented omissions.`,
    "",
    "## Documents",
    "",
    table(
      ["File", "Title", "Audience", "Depends on"],
      blueprint.docs.map((d) => [`docs/${fileSlug(d.id, d.title)}`, d.title, d.audience, d.dependsOn.length ? d.dependsOn.join(", ") : "—"]),
    ),
    "",
    "## Not generated, and why",
    "",
    blueprint.skipped.length
      ? table(["Document", "Reason"], blueprint.skipped.map((s) => [s.title, s.reason]))
      : "Every applicable document was generated for this configuration.",
  ].join("\n");
}

export function fileSlug(id: string, title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${id.replace(/^doc-/, "")}-${base}.md`.replace(/^-/, "");
}

export function traceabilityMarkdown(blueprint: Blueprint): string {
  return [
    "# Requirement traceability matrix",
    "",
    "Every requirement maps to the documents that satisfy it and the tests that verify it. Requirements without tests are not complete, regardless of implementation status.",
    "",
    table(
      ["Requirement", "Statement", "Documents", "Tests", "Status"],
      blueprint.traceability.map((t) => [
        t.requirementId,
        t.requirement,
        t.documents.join(", "),
        t.tests.join("; "),
        t.covered ? "Verified by test plan" : "GAP — needs a test",
      ]),
    ),
    "",
    "## Coverage summary",
    "",
    `- Requirements: ${blueprint.traceability.length}`,
    `- With at least one test: ${blueprint.traceability.filter((t) => t.covered).length}`,
    `- Without a test: ${blueprint.traceability.filter((t) => !t.covered).length}`,
  ].join("\n");
}

export function readmeMarkdown(blueprint: Blueprint): string {
  const { summary, intake } = blueprint;
  return [
    `# ${intake.productName} — Engineering Blueprint`,
    "",
    `> ${intake.oneLiner}`,
    "",
    "## What this is",
    "",
    "A validated engineering package for a product, generated from a structured intake. It contains requirements, architecture, data models, API contracts, security controls, testing plans, delivery phases, and staged coding-agent prompts — cross-referenced rather than a pile of templates.",
    "",
    "## At a glance",
    "",
    table(
      ["Attribute", "Value"],
      [
        ["Category", summary.categoryName],
        ["Platform", summary.platform],
        ["Risk", `${summary.riskTier} (ASVS ${summary.asvsLevel})`],
        ["Complexity", `${summary.complexity}, ~${summary.estimatedWeeks.min}-${summary.estimatedWeeks.max} weeks`],
        ["Documents", String(summary.documentCount)],
        ["Requirements", String(summary.requirementCount)],
        ["Security controls", String(summary.securityControlCount)],
        ["Traceability coverage", `${summary.coveragePercent}%`],
      ],
    ),
    "",
    "## How to use it",
    "",
    "1. Read `docs/00-readme.md` and `docs/01-project-brief.md`.",
    "2. Confirm the assumption and gap list in `docs/18-risks-and-gaps.md` before writing code.",
    "3. Give an engineering agent `docs/16-coding-prompts.md`, one phase at a time.",
    "4. Verify each phase against the acceptance criteria before starting the next.",
    "5. Update the traceability matrix as tests are written.",
    "",
    "## Honest limitations",
    "",
    "- This is a plan. It does not prove the built system is secure, compliant, or performant.",
    "- Compliance sections flag duties to investigate with counsel; they are not legal advice.",
    "- Estimates are ranges for planning, not commitments.",
  ].join("\n");
}

const PLATFORM_PHRASE: Record<string, string> = {
  web: "a responsive web application",
  mobile: "native mobile applications for iOS and Android",
  "web-and-mobile": "a responsive web application plus companion mobile apps",
};

export function executiveSummary(blueprint: Blueprint): string {
  const { summary, risk, intake } = blueprint;
  const driverLabels = risk.drivers.map((d) => d.label.toLowerCase());
  return [
    `# ${intake.productName} — Executive summary`,
    "",
    `**The product.** ${intake.oneLiner}`,
    "",
    `**The shape.** ${summary.categoryName} delivered as ${PLATFORM_PHRASE[summary.platform] ?? summary.platform}.`,
    "",
    `**The risk.** Scored ${risk.score}/100 (${summary.riskTier}), which sets the target assurance level to OWASP ASVS ${summary.asvsLevel} and selects ${summary.securityControlCount} priority controls. Drivers: ${driverLabels.join(", ")}.`,
    "",
    `**The plan.** ${capitalise(summary.complexity)} delivery, estimated at ${summary.estimatedWeeks.min}-${summary.estimatedWeeks.max} weeks across nine verified phases.`,
    "",
    `**The coverage.** ${summary.requirementCount} requirements, ${summary.documentCount} applicable documents, and ${summary.coveragePercent}% traceability coverage.`,
    "",
    "**The decision needed.** Confirm the assumptions in the risk register, agree the compliance regimes with counsel, and approve the phase plan. Nothing in this package is verified until it is built and the tests exist.",
  ].join("\n");
}

function capitalise(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}
