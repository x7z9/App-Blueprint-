import type { Blueprint, Category, FunctionalRequirement, Gap, Intake, NfrRequirement, RiskAssessment, SecurityControl } from "@/lib/domain/types";
import { ASVS_NOTE } from "@/lib/domain/categories/base";
import { bullets, callout, checklist, code, escapeMd, heading, joinSections, mermaid, meta, section, table } from "@/lib/generator/markdown";

/**
 * Core planning documents: brief, PRD, requirements, personas, journeys,
 * sitemap, screen inventory, stories, business rules, permission matrix.
 */

export interface CoreContext {
  intake: Intake;
  category: Category;
  risk: RiskAssessment;
  requirements: FunctionalRequirement[];
  nfrs: NfrRequirement[];
  controls: SecurityControl[];
  gaps: Gap[];
  blueprint: Blueprint;
}

const platformLabel = (p: Intake["platform"]): string =>
  ({ web: "Responsive web application", mobile: "Mobile application (iOS and Android)", "web-and-mobile": "Responsive web plus companion mobile apps" })[p];

export function projectBrief(ctx: CoreContext): string {
  const { intake, category, risk, gaps, controls } = ctx;
  return joinSections([
    heading(`${intake.productName} — Project Brief`, 1),
    meta([
      ["Category", `${category.name} (${category.group})`],
      ["Delivery surface", platformLabel(intake.platform)],
      ["Stage", intake.stage],
      ["Data classification", intake.dataSensitivity],
      ["Risk score", `${risk.score}/100 (${risk.tier}); target ASVS ${risk.asvsLevel}`],
      ["Generated", ctx.blueprint.createdAt],
    ]),
    section("The problem", `${escapeMd(intake.oneLiner)}\n\nThe product lives in the ${category.name.toLowerCase()} space. ${category.summary}`),
    section(
      "Who it is for",
      table(
        ["Audience", "What they need from this release"],
        [
          ["Primary users", category.roles.filter((r) => !r.staff).map((r) => r.name).join(", ")],
          ["Internal staff", category.roles.filter((r) => r.staff).map((r) => r.name).join(", ") || "None in the first release"],
          ["Delivery team", `${teamPhrase(intake.teamShape)} with a ${intake.budgetBand} budget`],
        ],
      ),
    ),
    section(
      "Scope of this blueprint",
      bullets([
        "An interconnected engineering package: requirements, architecture, data model, APIs, security, testing, delivery, and staged coding prompts.",
        "Documents are conditional: anything not applicable is listed in the manifest with a reason rather than silently omitted.",
        `Risk-driven control depth: ${controls.length} priority security controls for an ${risk.asvsLevel} target.`,
      ]),
    ),
    section(
      "Explicit non-goals",
      bullets(
        intake.outOfScope.length > 0
          ? intake.outOfScope
          : ["Visual design production files (Figma) — this package specifies behaviour and structure, not pixels.", "Infrastructure provisioning — deployment guidance only.", "Legal advice — compliance notes require qualified review."],
      ),
    ),
    section(
      "Assumptions to confirm",
      bullets(gaps.filter((g) => g.kind === "assumption").map((g) => `${g.summary} ${g.recommendation}`)),
    ),
    section(
      "Definition of success",
      table(
        ["Measure", "Target", "Source"],
        category.metrics.map((m) => [m.name, m.target, m.source]),
      ),
    ),
    callout("warning", "This brief is a plan. Nothing here proves that a built system is secure, compliant, or performant."),
  ]);
}

export function productRequirements(ctx: CoreContext): string {
  const { intake, category, blueprint } = ctx;
  return joinSections([
    heading(`${intake.productName} — Product Requirements Document`, 1),
    section("Product vision", `${escapeMd(intake.productName)} exists to ${lowerFirst(escapeMd(intake.oneLiner))}\n\n${category.summary}`, 2),
    section(
      "Goals and success metrics",
      table(["Goal", "Metric", "Target"], category.metrics.map((m) => [m.name, m.source, m.target])),
    ),
    section(
      "Functional requirements",
      table(
        ["ID", "Requirement", "Priority"],
        ctx.requirements.map((r) => [r.id, `${r.title}: ${r.statement}`, r.priority]),
      ),
    ),
    section(
      "Non-functional requirements",
      table(
        ["ID", "Category", "Requirement", "Target"],
        ctx.nfrs.map((n) => [n.id, n.category, n.statement, n.target]),
      ),
    ),
    section("Out of scope for this release", bullets(intake.outOfScope.length > 0 ? intake.outOfScope : ["Anything not listed in the functional requirements above."])),
    section("Release criteria", checklist([
      { text: "Every must-priority functional requirement has a passing test.", meta: "traceability matrix" },
      { text: "No open P0 security control is unverified.", meta: "security checklist" },
      { text: "Core Web Vitals budget met on the primary journey.", meta: "performance NFR" },
      { text: "Accessibility audit completed with no critical findings.", meta: "WCAG 2.2 AA" },
      { text: "Rollback rehearsed and documented.", meta: "deployment plan" },
    ])),
    section(
      "Document map",
      table(
        ["Document", "Purpose", "Depends on"],
        blueprint.docs.map((d) => [d.title, d.purpose, d.dependsOn.length ? d.dependsOn.join(", ") : "—"]),
      ),
    ),
  ]);
}

export function userPersonas(ctx: CoreContext): string {
  const { category, intake } = ctx;
  return joinSections([
    heading(`${intake.productName} — User Personas`, 1),
    `Personas are derived from the category model. Each maps to a role in the permission matrix, so persona decisions translate directly into testable authorisation rules.`,
    ...category.roles.map((role) =>
      section(
        role.name,
        joinSections([
          role.description,
          `**Primary needs**\n\n${bullets(role.permissions.map(prettyPermission))}`,
          `**Success looks like:** completing their core task without support tickets, with confidence that the action was recorded.`,
          `**Failure modes to design out:** unclear permission boundaries, silent errors, and workflows that require leaving the product.`,
        ]),
        3,
      ),
    ),
  ]);
}

export function userJourneys(ctx: CoreContext): string {
  const { category, intake } = ctx;
  return joinSections([
    heading(`${intake.productName} — User Journeys`, 1),
    `Each journey ends in a measurable outcome. Steps name the actor and the system response so engineering can implement the behaviour, not just the screen.`,
    ...category.journeys.map((journey) => {
      const flow = mermaid(
        [
          "sequenceDiagram",
          "    autonumber",
          ...journey.steps.flatMap((s) => [`    participant ${alias(s.actor)} as ${s.actor}`, `    ${alias(s.actor)}->>System: ${sanitizeMermaid(s.action)}`, `    System-->>${alias(s.actor)}: ${sanitizeMermaid(s.systemResponse)}`]),
        ].join("\n"),
      );
      return section(
        journey.name,
        joinSections([
          `**Goal:** ${escapeMd(journey.goal)}`,
          table(["Step", "Actor", "Action", "System response"], journey.steps.map((s, i) => [String(i + 1), s.actor, s.action, s.systemResponse])),
          flow,
          `**Failure handling:** every step must have an error path that preserves entered data and offers a recovery action.`,
        ]),
        3,
      );
    }),
  ]);
}

export function sitemapDocument(ctx: CoreContext): string {
  const { category, intake } = ctx;
  const tree = mermaid(
    [
      "flowchart TD",
      "    root[\"Root\"]",
      ...category.screens.map((s, i) => `    n${i}["${sanitizeMermaid(s.name)}\\n${sanitizeMermaid(s.route)}"]`),
      ...category.screens.map((_, i) => `    root --> n${i}`),
    ].join("\n"),
  );
  return joinSections([
    heading(`${intake.productName} — Sitemap and Navigation`, 1),
    section("Information architecture", tree),
    section(
      "Navigation rules",
      bullets([
        "One primary action per screen; secondary actions are visually subordinate.",
        "Navigation state is derivable from the URL so deep links and back/forward always work.",
        "Destructive actions never live beside the primary action in a navigation bar.",
        "Role-restricted destinations are absent from navigation and still enforced server-side.",
      ]),
    ),
    section(
      "Route inventory",
      table(["Screen", "Route", "Accessible by"], category.screens.map((s) => [s.name, s.route, s.roles.join(", ")])),
    ),
  ]);
}

export function screenInventory(ctx: CoreContext): string {
  const { category, intake } = ctx;
  const full = [...category.screens];
  return joinSections([
    heading(`${intake.productName} — Screen Inventory and States`, 1),
    `Every screen has explicit states. A screen without an empty, error, and recovery state is incomplete.`,
    ...full.map((screen) =>
      section(
        `${screen.name} — \`${screen.route}\``,
        joinSections([
          escapeMd(screen.purpose),
          table(
            ["Dimension", "Definition"],
            [
              ["Roles", screen.roles.join(", ")],
              ["States", screen.states.join(", ")],
              ["Loading", "Skeleton matching final layout; no spinner-only screens."],
              ["Empty", "Explains why it is empty and the next best action."],
              ["Error", "Plain-language message, correlation id, and a retry that does not lose input."],
            ],
          ),
        ]),
        3,
      ),
    ),
  ]);
}

export function userStories(ctx: CoreContext): string {
  const { intake, requirements } = ctx;
  const storyRows = requirements
    .filter((r) => r.priority === "must")
    .map((r) => [r.id, `As a user of ${escapeMd(intake.productName)}, I need ${escapeMd(r.title.toLowerCase())} so that ${escapeMd(r.statement.replace(/^The system shall /, ""))}`.slice(0, 240)]);

  return joinSections([
    heading(`${intake.productName} — User Stories and Acceptance Criteria`, 1),
    section(
      "Stories",
      table(["Requirement", "Story"], storyRows),
    ),
    section(
      "Acceptance criteria (Given / When / Then)",
      requirements
        .slice(0, 18)
        .map((r) =>
          joinSections([
            `### ${r.id} — ${escapeMd(r.title)}`,
            r.acceptance
              .map((criterion, i) => `**AC${i + 1}.** Given the system is in normal operation, when the scenario "${escapeMd(criterion)}" is exercised, then the described outcome is observed and recorded by a test.`)
              .join("\n\n"),
          ]),
        )
        .join("\n\n"),
    ),
  ]);
}

export function businessRulesDocument(ctx: CoreContext): string {
  const { category, intake } = ctx;
  return joinSections([
    heading(`${intake.productName} — Business Rules`, 1),
    `Business rules are enforced server-side and covered by tests. A rule that exists only in validation copy is not a rule.`,
    table(["#", "Rule"], category.businessRules.map((rule, i) => [String(i + 1), rule])),
    section("Conflict resolution", bullets([
      "Where two rules conflict, the more restrictive rule wins unless it would prevent a legally required action.",
      "Rule changes require a migration note and a version bump of affected documents.",
    ])),
  ]);
}

export function roleMatrix(ctx: CoreContext): string {
  const { category, intake } = ctx;
  const permissions = Array.from(new Set(category.roles.flatMap((r) => r.permissions))).sort();
  const header = ["Permission", ...category.roles.map((r) => r.name)];
  const rows = permissions.map((p) => [p, ...category.roles.map((r) => (r.permissions.includes(p) ? "✔" : r.permissions.some((x) => x.endsWith("*") && p.startsWith(x.slice(0, -1))) ? "✔ (scope)" : ""))]);
  return joinSections([
    heading(`${intake.productName} — Roles and Permission Matrix`, 1),
    `Permissions are named `,
    code("text", "resource:action.scope"),
    `Every endpoint declares the permission it requires. Absence of a grant is a denial. Staff permissions are additionally time-boxed and reviewed monthly.`,
    table(header, rows),
    section("Authorisation rules", bullets([
      "Deny by default: an endpoint without a declared permission fails closed.",
      "Scope is resolved from the authenticated membership, never from request parameters.",
      "Role changes are audited with before and after state, actor, and reason.",
      "A user cannot grant a role with permissions they do not themselves hold.",
      "Break-glass access is time-boxed, requires a written reason, and alerts the approver.",
    ])),
    callout("note", "The matrix is generated from the category model. If you add a permission, add it to the role that should have it and regenerate the package."),
  ]);
}

export function nfrDocument(ctx: CoreContext): string {
  const { nfrs, intake, risk } = ctx;
  return joinSections([
    heading(`${intake.productName} — Non-Functional Requirements`, 1),
    `Targets are testable and measurable. When a target cannot be met, record an accepted risk with an owner and a review date rather than silently missing it.`,
    table(["ID", "Category", "Requirement", "Target", "Verification"], nfrs.map((n) => [n.id, n.category, n.statement, n.target, n.verification])),
    section("Assurance target", `Risk tier **${risk.tier}** selects **OWASP ASVS ${risk.asvsLevel}**. ${ASVS_NOTE}`),
  ]);
}

/* ---------------------------------- utils --------------------------------- */

function alias(actor: string): string {
  const cleaned = actor.replace(/[^A-Za-z0-9]/g, "");
  return cleaned ? cleaned[0]!.toUpperCase() + cleaned.slice(1) : "Actor";
}

function sanitizeMermaid(text: string): string {
  return text.replace(/[<>:";{}[\]`]/g, "").replace(/\n/g, " ").slice(0, 90);
}

function prettyPermission(permission: string): string {
  return permission.replace(/:/g, " → ").replace(/\*/g, "all");
}

function teamPhrase(shape: Intake["teamShape"]): string {
  return { solo: "One engineer", "small-team": "A small team (2-8)", "multi-team": "Several teams" }[shape];
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}
