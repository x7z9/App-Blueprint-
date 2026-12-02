import { getCategory } from "@/lib/domain/categories";
import { assessRisk } from "@/lib/domain/risk";
import type {
  Blueprint,
  BlueprintSummary,
  GeneratedDoc,
  Intake,
  SkippedDoc,
  TraceLink,
} from "@/lib/domain/types";
import { deepFreeze } from "@/lib/domain/safe-json";
import { sha256Hex } from "@/lib/security/sha256";
import { agentInstructions, buildPhases, codingPrompts } from "@/lib/generator/documents/prompts";
import {
  apiDocument,
  authenticationDesign,
  backendArchitecture,
  dataModel,
  deploymentPlan,
  estimates,
  frontendArchitecture,
  maintenanceGuide,
  observabilityPlan,
  openApiDocument,
  privacyAssessment,
  riskRegister,
  testingStrategy,
  threatModel,
} from "@/lib/generator/documents/technical";
import { auditLogDesign, securityChecklist, securityDocument } from "@/lib/generator/documents/security";
import {
  businessRulesDocument,
  nfrDocument,
  productRequirements,
  projectBrief,
  roleMatrix,
  screenInventory,
  sitemapDocument,
  userJourneys,
  userPersonas,
  userStories,
  type CoreContext,
} from "@/lib/generator/documents/core";
import { executiveSummary, manifestMarkdown, readmeMarkdown, traceabilityMarkdown } from "@/lib/generator/documents/meta";
import { findGaps, generateNfrs, generateRequirements } from "@/lib/generator/requirements";
import { generateControls } from "@/lib/generator/controls";

export const GENERATOR_VERSION = "1.0.0";

/**
 * Generation is a four-stage pipeline, in this exact order:
 *
 *   1. derive   — risk, requirements, NFRs, controls, gaps (pure functions)
 *   2. plan     — which documents exist, which are deliberately skipped
 *   3. summarise — counts, complexity, estimate, traceability coverage
 *   4. render   — every document, with a complete summary already available
 *
 * Doing 2 and 3 before 4 matters: documents such as the README and the roadmap
 * quote the summary, and rendering them earlier produces empty values. That
 * ordering defect is now covered by tests/unit/templates.test.ts.
 */

interface DocPlan {
  id: string;
  title: string;
  purpose: string;
  audience: GeneratedDoc["audience"];
  format: GeneratedDoc["format"];
  dependsOn: string[];
  requirementsFor: (reqs: { id: string; title: string; acceptance: string[]; priority: string }[]) => string[];
  rationale: string;
  render: (blueprint: Blueprint) => string;
  data?: (blueprint: Blueprint) => unknown;
}

/**
 * Deterministic fingerprint of an intake.
 *
 * Uses the portable SHA-256 in `lib/security/sha256.ts` rather than
 * `node:crypto` so the generator also runs in the browser, where the static
 * (GitHub Pages) build does all generation client-side.
 */
function stableId(intake: Intake): string {
  const material = JSON.stringify(intake);
  return sha256Hex(material).slice(0, 24);
}

function complexityOf(intake: Intake, riskScore: number): BlueprintSummary["complexity"] {
  const surface = intake.platform === "web-and-mobile" ? 2 : 1;
  const score = riskScore + intake.integrations.length * 2 + surface * 6 + intake.mustHaveFeatures.length * 2;
  if (score >= 80) return "enterprise";
  if (score >= 55) return "complex";
  if (score >= 30) return "standard";
  return "lean";
}

function estimateWeeks(complexity: BlueprintSummary["complexity"]): { min: number; max: number } {
  return {
    lean: { min: 3, max: 6 },
    standard: { min: 6, max: 12 },
    complex: { min: 12, max: 20 },
    enterprise: { min: 20, max: 34 },
  }[complexity];
}

/** Documents that are deliberately omitted for some configurations. */
function planSkipped(intake: Intake): SkippedDoc[] {
  const skipped: SkippedDoc[] = [];
  if (intake.compliance.length === 0 && intake.dataSensitivity === "public") {
    skipped.push({ id: "doc-22", title: "Privacy and compliance assessment", reason: "No personal data or regulatory regime declared. Revisit if that changes." });
  }
  if (intake.payments === "none") {
    skipped.push({ id: "doc-payments", title: "Payment integration design", reason: "No payment model selected, so there is no money path to design." });
  }
  if (intake.platform === "web") {
    skipped.push({ id: "doc-mobile", title: "Mobile release and store plan", reason: "Web-only delivery; store submission, signing, and push provisioning do not apply." });
  }
  if (intake.teamShape === "solo") {
    skipped.push({ id: "doc-oncall", title: "Multi-team on-call rotation", reason: "Single-person team; a documented escalation path replaces a rotation." });
  }
  return skipped;
}

const DOC_PLANS: DocPlan[] = [
  {
    id: "doc-00",
    title: "README",
    purpose: "Entry point and honest limitations of the package.",
    audience: "stakeholder",
    format: "markdown",
    dependsOn: [],
    requirementsFor: () => [],
    rationale: "Every package needs a single front door.",
    render: (b) => readmeMarkdown(b),
  },
  {
    id: "doc-01",
    title: "Executive summary",
    purpose: "One-page decision brief for stakeholders.",
    audience: "stakeholder",
    format: "markdown",
    dependsOn: ["doc-00"],
    requirementsFor: () => [],
    rationale: "Stakeholders approve or stop the project from one page.",
    render: (b) => executiveSummary(b),
  },
  {
    id: "doc-02",
    title: "Project brief",
    purpose: "Problem, audience, scope, non-goals, and success measures.",
    audience: "stakeholder",
    format: "markdown",
    dependsOn: ["doc-01"],
    requirementsFor: (reqs) => reqs.slice(0, 8).map((r) => r.id),
    rationale: "Defines what the project is and, more importantly, what it is not.",
    render: (b) => projectBrief(context(b)),
  },
  {
    id: "doc-03",
    title: "Product requirements document",
    purpose: "Vision, functional and non-functional requirements, release criteria.",
    audience: "stakeholder",
    format: "markdown",
    dependsOn: ["doc-02"],
    requirementsFor: (reqs) => reqs.map((r) => r.id),
    rationale: "The contract between product and engineering.",
    render: (b) => productRequirements(context(b)),
  },
  {
    id: "doc-04",
    title: "Functional requirements",
    purpose: "Testable functional requirements with source and acceptance criteria.",
    audience: "engineer",
    format: "markdown",
    dependsOn: ["doc-03"],
    requirementsFor: (reqs) => reqs.map((r) => r.id),
    rationale: "Traceability depends on individually numbered requirements.",
    render: (b) => requirementsDocument(b),
  },
  {
    id: "doc-05",
    title: "Non-functional requirements",
    purpose: "Measurable quality targets with verification methods.",
    audience: "engineer",
    format: "markdown",
    dependsOn: ["doc-03"],
    requirementsFor: () => [],
    rationale: "Quality attributes are the requirements most often skipped and most often regretted.",
    render: (b) => nfrDocument(context(b)),
  },
  {
    id: "doc-06",
    title: "User personas",
    purpose: "Role-derived personas tied to the permission matrix.",
    audience: "stakeholder",
    format: "markdown",
    dependsOn: ["doc-02"],
    requirementsFor: () => [],
    rationale: "Personas translate directly into authorisation tests.",
    render: (b) => userPersonas(context(b)),
  },
  {
    id: "doc-07",
    title: "User journeys",
    purpose: "Step-level journeys with system responses and failure paths.",
    audience: "stakeholder",
    format: "markdown",
    dependsOn: ["doc-06"],
    requirementsFor: (reqs) => reqs.filter((r) => r.title.startsWith("Journey")).map((r) => r.id),
    rationale: "Journeys make the system's behaviour testable, not just its screens.",
    render: (b) => userJourneys(context(b)),
  },
  {
    id: "doc-08",
    title: "Sitemap and navigation",
    purpose: "Information architecture and route inventory.",
    audience: "engineer",
    format: "markdown",
    dependsOn: ["doc-07"],
    requirementsFor: () => [],
    rationale: "Route structure must be derivable from the URL for deep-link correctness.",
    render: (b) => sitemapDocument(context(b)),
  },
  {
    id: "doc-09",
    title: "Screen inventory",
    purpose: "Every screen with roles and explicit states.",
    audience: "engineer",
    format: "markdown",
    dependsOn: ["doc-08"],
    requirementsFor: () => [],
    rationale: "Screens without empty and error states are incomplete by definition.",
    render: (b) => screenInventory(context(b)),
  },
  {
    id: "doc-10",
    title: "User stories and acceptance criteria",
    purpose: "Stories with Given/When/Then criteria.",
    audience: "engineer",
    format: "markdown",
    dependsOn: ["doc-04"],
    requirementsFor: (reqs) => reqs.filter((r) => r.priority === "must").map((r) => r.id),
    rationale: "Acceptance criteria are what a coding agent is graded against.",
    render: (b) => userStories(context(b)),
  },
  {
    id: "doc-11",
    title: "Business rules",
    purpose: "Server-enforced rules that define correct behaviour.",
    audience: "engineer",
    format: "markdown",
    dependsOn: ["doc-05"],
    requirementsFor: () => [],
    rationale: "Business rules are where subtle correctness bugs concentrate.",
    render: (b) => businessRulesDocument(context(b)),
  },
  {
    id: "doc-12",
    title: "Roles and permission matrix",
    purpose: "Role-to-permission matrix with authorisation rules.",
    audience: "security",
    format: "markdown",
    dependsOn: ["doc-06", "doc-10"],
    requirementsFor: () => [],
    rationale: "Authorisation is the highest-impact control and needs an explicit matrix.",
    render: (b) => roleMatrix(context(b)),
  },
  {
    id: "doc-13",
    title: "Frontend architecture",
    purpose: "Component, state, accessibility, and performance decisions.",
    audience: "engineer",
    format: "markdown",
    dependsOn: ["doc-09"],
    requirementsFor: () => [],
    rationale: "Front-end decisions determine the accessibility and Core Web Vitals outcome.",
    render: (b) => frontendArchitecture(context(b)),
  },
  {
    id: "doc-14",
    title: "Backend architecture",
    purpose: "Module boundaries, request pipeline, transactions, jobs.",
    audience: "engineer",
    format: "markdown",
    dependsOn: ["doc-13"],
    requirementsFor: () => [],
    rationale: "Module boundaries prevent the hidden write paths where invariant bugs live.",
    render: (b) => backendArchitecture(context(b)),
  },
  {
    id: "doc-15",
    title: "Data model and ERD",
    purpose: "Entities, fields, relations, conventions, and indexing.",
    audience: "engineer",
    format: "mermaid",
    dependsOn: ["doc-14"],
    requirementsFor: () => [],
    rationale: "Constraints in the database are the last line of defence for correctness.",
    render: (b) => dataModel(context(b)),
  },
  {
    id: "doc-16",
    title: "API contract guide",
    purpose: "Conventions, status codes, versioning, and idempotency.",
    audience: "engineer",
    format: "markdown",
    dependsOn: ["doc-15"],
    requirementsFor: () => [],
    rationale: "The contract is the interface other teams and agents build against.",
    render: (b) => apiDocument(context(b)),
    data: (b) => b.openapi,
  },
  {
    id: "doc-17",
    title: "Authentication and session design",
    purpose: "Sign-in, sessions, recovery, and MFA.",
    audience: "security",
    format: "markdown",
    dependsOn: ["doc-12"],
    requirementsFor: (reqs) => reqs.filter((r) => r.title.includes("Account access")).map((r) => r.id),
    rationale: "Session design is the most common source of account takeover.",
    render: (b) => authenticationDesign(context(b)),
  },
  {
    id: "doc-18",
    title: "Security architecture and controls",
    purpose: "Control matrix with ASVS references and evidence.",
    audience: "security",
    format: "markdown",
    dependsOn: ["doc-17"],
    requirementsFor: () => [],
    rationale: "Security must be integrated, not appended at the end.",
    render: (b) => securityDocument(context(b)),
  },
  {
    id: "doc-19",
    title: "Threat model",
    purpose: "STRIDE threat register with controls and severity.",
    audience: "security",
    format: "markdown",
    dependsOn: ["doc-18"],
    requirementsFor: () => [],
    rationale: "Controls without a threat model protect the wrong things.",
    render: (b) => threatModel(context(b)),
  },
  {
    id: "doc-20",
    title: "Security verification checklist",
    purpose: "Verifiable controls with evidence requirements and launch gates.",
    audience: "security",
    format: "markdown",
    dependsOn: ["doc-19"],
    requirementsFor: () => [],
    rationale: "An untested control is an unverified assumption.",
    render: (b) => securityChecklist(context(b)),
  },
  {
    id: "doc-21",
    title: "Audit logging design",
    purpose: "Event catalogue, schema, and tamper-resistant pipeline.",
    audience: "security",
    format: "markdown",
    dependsOn: ["doc-20"],
    requirementsFor: () => [],
    rationale: "Audit logs are the accountability layer for every other control.",
    render: (b) => auditLogDesign(context(b)),
  },
  {
    id: "doc-22",
    title: "Privacy and compliance assessment",
    purpose: "Data inventory, lawful basis, rights, and regime duties.",
    audience: "security",
    format: "markdown",
    dependsOn: ["doc-15"],
    requirementsFor: () => [],
    rationale: "Privacy obligations change the data model, so they come before code.",
    render: (b) => privacyAssessment(context(b)),
  },
  {
    id: "doc-23",
    title: "Testing strategy",
    purpose: "Test pyramid, security cases, gates, and test data policy.",
    audience: "engineer",
    format: "markdown",
    dependsOn: ["doc-05", "doc-20"],
    requirementsFor: () => [],
    rationale: "Release gates convert quality intentions into a merge condition.",
    render: (b) => testingStrategy(context(b)),
  },
  {
    id: "doc-24",
    title: "Deployment and operations",
    purpose: "Environments, CI/CD, strategy, rollback, readiness.",
    audience: "operations",
    format: "markdown",
    dependsOn: ["doc-14"],
    requirementsFor: () => [],
    rationale: "A deployable skeleton on day one prevents integration surprises.",
    render: (b) => deploymentPlan(context(b)),
  },
  {
    id: "doc-25",
    title: "Observability and maintenance",
    purpose: "Signals, dashboards, cadence, incident response.",
    audience: "operations",
    format: "markdown",
    dependsOn: ["doc-24"],
    requirementsFor: () => [],
    rationale: "You cannot operate what you cannot observe.",
    render: (b) => observabilityPlan(context(b)),
  },
  {
    id: "doc-26",
    title: "Maintenance and handover guide",
    purpose: "Repository conventions, local setup, backlog seeds.",
    audience: "contributor",
    format: "markdown",
    dependsOn: ["doc-25"],
    requirementsFor: () => [],
    rationale: "Handover is where most projects quietly rot.",
    render: (b) => maintenanceGuide(context(b)),
  },
  {
    id: "doc-27",
    title: "Delivery roadmap and estimates",
    purpose: "Phased plan with exit criteria and effort ranges.",
    audience: "stakeholder",
    format: "markdown",
    dependsOn: ["doc-24"],
    requirementsFor: () => [],
    rationale: "Sequencing prevents starting phase N+1 on an unverified phase N.",
    render: (b) => estimates(context(b)),
  },
  {
    id: "doc-28",
    title: "Risk register and open questions",
    purpose: "Scoring drivers, risks, assumptions, open questions.",
    audience: "stakeholder",
    format: "markdown",
    dependsOn: ["doc-27"],
    requirementsFor: () => [],
    rationale: "Named risks get owners; unnamed risks become incidents.",
    render: (b) => riskRegister(context(b)),
  },
  {
    id: "doc-29",
    title: "Staged coding prompts",
    purpose: "Nine independently verifiable agent prompts with acceptance criteria.",
    audience: "engineer",
    format: "markdown",
    dependsOn: ["doc-03", "doc-18"],
    requirementsFor: () => [],
    rationale: "One enormous prompt produces demo code; phases produce products.",
    render: (b) => codingPrompts(context(b)),
  },
  {
    id: "doc-30",
    title: "AGENTS.md",
    purpose: "Repository-level instructions for coding agents.",
    audience: "contributor",
    format: "markdown",
    dependsOn: ["doc-29"],
    requirementsFor: () => [],
    rationale: "Agents repeat mistakes unless the rules live in the repository.",
    render: (b) => agentInstructions(context(b)),
  },
  {
    id: "doc-31",
    title: "Requirement traceability matrix",
    purpose: "Requirement to document and test mapping.",
    audience: "stakeholder",
    format: "json",
    dependsOn: ["doc-04", "doc-23"],
    requirementsFor: () => [],
    rationale: "Traceability is how you know a requirement was actually satisfied.",
    render: (b) => traceabilityMarkdown(b),
    data: (b) => ({ traceability: b.traceability, coveragePercent: b.summary.coveragePercent }),
  },
  {
    id: "doc-32",
    title: "Package manifest",
    purpose: "Every file, its version, and its dependencies.",
    audience: "contributor",
    format: "json",
    dependsOn: [],
    requirementsFor: () => [],
    rationale: "A package without a manifest is a folder of files.",
    render: (b) => manifestMarkdown(b),
    data: (b) => ({
      project: b.intake.productName,
      generatorVersion: GENERATOR_VERSION,
      schemaVersion: b.schemaVersion,
      createdAt: b.createdAt,
      files: b.docs.map((d) => ({ id: d.id, title: d.title, format: d.format, dependsOn: d.dependsOn })),
      skipped: b.skipped,
    }),
  },
];

function context(blueprint: Blueprint): CoreContext {
  const category = getCategory(blueprint.intake.categoryId);
  if (!category) throw new Error(`Unknown category: ${blueprint.intake.categoryId}`);
  return {
    intake: blueprint.intake,
    category,
    risk: blueprint.risk,
    requirements: blueprint.requirements,
    nfrs: blueprint.nfrs,
    controls: blueprint.controls,
    gaps: blueprint.gaps,
    blueprint,
  };
}

export interface GenerateOptions {
  /** Override the creation timestamp (tests and reproducible exports). */
  now?: string;
}

/**
 * Generate a complete blueprint.
 *
 * Pure and deterministic: the same intake and timestamp produce byte-identical
 * output. No network access, no model calls, no hidden state.
 */
/**
 * Number of documents the generator can emit. Derived from the plan table so
 * marketing copy cannot drift from the implementation.
 */
export const documentCount = DOC_PLANS.length;

export function generateBlueprint(intake: Intake, options: GenerateOptions = {}): Blueprint {
  const category = getCategory(intake.categoryId);
  if (!category) throw new Error(`Unknown category: ${intake.categoryId}`);

  const createdAt = options.now ?? new Date().toISOString();

  /* 1. Derive -------------------------------------------------------------- */
  const risk = assessRisk(intake);
  const requirements = generateRequirements(intake, category);
  const nfrs = generateNfrs(intake, risk);
  const controls = generateControls(intake, category, risk);
  const gaps = findGaps(intake, category, risk);

  /* 2. Plan ---------------------------------------------------------------- */
  const skipped = planSkipped(intake);
  const skippedIds = new Set(skipped.map((s) => s.id));
  const plannedDocs = DOC_PLANS.filter((p) => !skippedIds.has(p.id));

  /* 3. Summarise ----------------------------------------------------------- */
  const traceability: TraceLink[] = requirements.map((r) => {
    const owning = plannedDocs.filter((p) => p.requirementsFor(requirements).includes(r.id)).map((p) => p.title);
    return {
      requirementId: r.id,
      requirement: r.title,
      documents: owning.length > 0 ? owning : ["Product requirements document"],
      tests: r.acceptance.map((_, i) => `Test ${r.id}/AC${i + 1}`),
      covered: r.acceptance.length > 0,
    };
  });

  const coveragePercent =
    traceability.length === 0
      ? 100
      : Math.round((traceability.filter((t) => t.covered).length / traceability.length) * 100);

  const complexity = complexityOf(intake, risk.score);

  const summary: BlueprintSummary = {
    productName: intake.productName,
    categoryName: category.name,
    platform: intake.platform,
    riskTier: risk.tier,
    asvsLevel: risk.asvsLevel,
    documentCount: plannedDocs.length,
    skippedCount: skipped.length,
    requirementCount: requirements.length,
    securityControlCount: controls.length,
    coveragePercent,
    complexity,
    estimatedWeeks: estimateWeeks(complexity),
  };

  /* 4. Render -------------------------------------------------------------- */
  const openapi = openApiDocument({
    intake,
    category,
    risk,
    requirements,
    nfrs,
    controls,
    gaps,
    blueprint: null as unknown as Blueprint,
  });

  const shell: Blueprint = {
    schemaVersion: "1.0",
    id: stableId(intake),
    createdAt,
    generatorVersion: GENERATOR_VERSION,
    intake,
    category: { id: category.id, name: category.name, group: category.group },
    summary,
    risk,
    requirements,
    nfrs,
    controls,
    gaps,
    docs: [],
    skipped,
    traceability,
    openapi,
  };

  const docs: GeneratedDoc[] = plannedDocs.map((plan) => ({
    id: plan.id,
    title: plan.title,
    purpose: plan.purpose,
    audience: plan.audience,
    format: plan.format,
    markdown: plan.render(shell),
    data: plan.data ? plan.data(shell) : undefined,
    dependsOn: plan.dependsOn,
    requirements: plan.requirementsFor(requirements),
    rationale: plan.rationale,
    version: GENERATOR_VERSION,
  }));

  let blueprint: Blueprint = { ...shell, docs };

  // Two documents describe the package itself (manifest and traceability), so
  // they are re-rendered once the document list exists. Rendering them in the
  // main pass would produce a manifest that omits every file.
  blueprint = {
    ...blueprint,
    docs: blueprint.docs.map((doc) => {
      const plan = DOC_PLANS.find((p) => p.id === doc.id);
      if (!plan || !["doc-31", "doc-32"].includes(doc.id)) return doc;
      return {
        ...doc,
        markdown: plan.render(blueprint),
        data: plan.data ? plan.data(blueprint) : undefined,
      };
    }),
  };

  return deepFreeze(blueprint);
}

function requirementsDocument(blueprint: Blueprint): string {
  return [
    "# Functional requirements",
    "",
    "Each requirement is numbered, sourced, and testable. The ID is stable for traceability.",
    "",
    ...blueprint.requirements.map((r) =>
      [
        `## ${r.id} — ${r.title}`,
        "",
        `**Statement.** ${r.statement}`,
        "",
        `**Priority.** ${r.priority}  `,
        `**Source.** ${r.source}`,
        "",
        "**Acceptance criteria:**",
        "",
        ...r.acceptance.map((a, i) => `${i + 1}. ${a}`),
        "",
      ].join("\n"),
    ),
  ].join("\n");
}

export { buildPhases };
