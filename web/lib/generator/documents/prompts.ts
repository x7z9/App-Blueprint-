import type { Intake } from "@/lib/domain/types";
import { escapeMd, heading, joinSections, section } from "@/lib/generator/markdown";
import type { CoreContext } from "./core";

/**
 * Staged coding-agent prompts.
 *
 * Each phase is independently verifiable, names its dependencies, and forbids
 * the shortcuts that produce demo-quality output (fake backends, placeholder
 * buttons, weakened security). The prompts reference the other documents in
 * the package so an agent does not have to invent requirements.
 */

export interface Phase {
  id: string;
  title: string;
  objective: string;
  context: string[];
  inputs: string[];
  steps: string[];
  acceptance: string[];
  tests: string[];
  done: string;
}

export function buildPhases(ctx: CoreContext): Phase[] {
  const { intake, category, risk } = ctx;
  return [
    {
      id: "phase-01",
      title: "Project foundation and security baseline",
      objective: "Stand up a deployable skeleton with the security and quality baseline already enforced, before any product feature exists.",
      context: [
        `Product: ${intake.productName} — ${intake.oneLiner}`,
        `Category: ${category.name}; platforms: ${intake.platform}; target assurance: OWASP ASVS ${risk.asvsLevel}.`,
      ],
      inputs: ["Project brief", "Non-functional requirements", "Security architecture", "Deployment plan"],
      steps: [
        "Initialise the repository with TypeScript strict mode, linting, formatting, and a required-CI configuration.",
        "Add environment validation that fails fast on missing configuration and never prints secret values.",
        "Implement health and readiness endpoints.",
        "Add the security header middleware including a nonce-based CSP.",
        "Add request id propagation and structured JSON logging with PII redaction.",
        "Add a /api/health style smoke test plus a Playwright test that loads the homepage.",
        "Configure a preview deploy per pull request and a staging environment.",
      ],
      acceptance: [
        "A fresh clone can run typecheck, tests, and build with one command.",
        "The deployed app returns the required security headers.",
        "CI blocks merges on failing tests or type errors.",
      ],
      tests: ["Header assertions", "Health endpoint", "Environment validation failures", "Homepage smoke"],
      done: "The pipeline is green, staging is live, and every later phase inherits the baseline.",
    },
    {
      id: "phase-02",
      title: "Identity and session management",
      objective: "Build authentication that is secure by default, with revocable server-side sessions.",
      context: [`Sign-in methods: ${intake.authMethods.join(", ")}.`, "Reference: authentication design and control SC identity group."],
      inputs: ["Authentication and session design", "Threat model", "Security checklist"],
      steps: [
        "Implement sign-up, verification, sign-in, sign-out, and account recovery using a maintained auth library.",
        "Hash passwords with Argon2id, enforce the password policy, and check breached-password lists.",
        "Create server-side session records; set HttpOnly, Secure, SameSite cookies with the __Host- prefix.",
        "Rotate the session id on sign-in and privilege change; support sign-out-everywhere.",
        "Rate-limit authentication and recovery endpoints per account and per IP.",
        "Add MFA enrolment and enforcement for privileged roles where a method other than 'none' is configured.",
      ],
      acceptance: [
        "Invalid credentials return a uniform message and uniform timing.",
        "A revoked session cannot be reused.",
        "Recovery does not reveal whether an account exists.",
      ],
      tests: ["Session lifecycle", "Rate-limit behaviour", "Recovery token single-use", "MFA enforcement for admin"],
      done: "Auth is complete, tested, and every failure path is deliberate.",
    },
    {
      id: "phase-03",
      title: "Data layer, migrations, and tenant isolation",
      objective: "Create the schema with constraints that make invalid states impossible, and isolation enforced twice.",
      context: [`Tenancy model: ${intake.tenancy}.`, "Reference: data model and ERD."],
      inputs: ["Data model", "Indexing plan", "Permission matrix"],
      steps: [
        "Write forward-only migrations for every entity in the data model.",
        "Add CHECK constraints for enums, positive quantities, and time-range validity.",
        "Add unique constraints for business keys and idempotency keys.",
        "Create the tenant-scoped repository helper that throws without tenant context.",
        "Enable row-level security policies where the database supports it.",
        "Seed synthetic fixtures behind a dev-only command.",
      ],
      acceptance: [
        "A migration from empty and from the previous release both succeed.",
        "Cross-tenant reads fail at both the application and database layers.",
        "No table lacks its tenant or owner key.",
      ],
      tests: ["Migration up/down", "Constraint violation cases", "Two-tenant isolation", "Repository throws without context"],
      done: "The database encodes the invariants; application bugs cannot silently corrupt data.",
    },
    {
      id: "phase-04",
      title: "Authorisation and the permission matrix",
      objective: "Enforce the permission matrix on the server for every operation, with negative tests per role.",
      context: ["Reference: roles and permission matrix, security controls SC access group."],
      inputs: ["Permission matrix", "Security architecture"],
      steps: [
        "Implement a `can(actor, permission, resource)` helper with deny-by-default semantics.",
        "Declare the required permission on every route handler and server action.",
        "Resolve scope from the authenticated membership; never from request parameters.",
        "Add step-up authentication to high-impact actions.",
        "Write negative tests for each role and each protected route.",
      ],
      acceptance: [
        "Every route has an explicit permission declaration (a coverage test enforces it).",
        "No role can perform outside its matrix row.",
        "Denied attempts are audited.",
      ],
      tests: ["Role matrix negative tests", "Route coverage test", "Step-up challenge", "Audit on denial"],
      done: "Authorisation is central, testable, and impossible to forget.",
    },
    {
      id: "phase-05",
      title: `Core ${category.name} workflow`,
      objective: `Implement the primary product journey: ${category.journeys[0]?.name ?? "core workflow"}.`,
      context: [`Primary journey goal: ${category.journeys[0]?.goal ?? ""}`],
      inputs: ["User journeys", "Screen inventory", "Business rules", "API contract"],
      steps: [
        "Build the route handlers and server actions for the core entities with schema validation.",
        "Implement the screen states: loading, empty, error, recovery, and success.",
        "Enforce every business rule in the service layer with a test per rule.",
        "Add audit events for state changes.",
        "Wire optimistic UI only where the server rejects cleanly.",
      ],
      acceptance: [
        "The primary journey completes end to end in an E2E test.",
        "Every business rule has a test.",
        "No placeholder buttons exist for features presented as functional.",
      ],
      tests: ["Journey E2E", "Business rule unit tests", "Validation rejection", "Audit entries"],
      done: "A real user can complete the core job, and the tests prove it.",
    },
    {
      id: "phase-06",
      title: "Money, integrations, and idempotency",
      objective: "Add financial or third-party flows with exactly-once semantics and reconciliation.",
      context: [`Payment model: ${intake.payments}. Integrations: ${intake.integrations.join(", ") || "as specified in the brief"}.`],
      inputs: ["Data model", "API contract", "Deployment plan"],
      steps: [
        "Resolve all prices and entitlements server-side from a price table.",
        "Require an idempotency key on every write and enforce uniqueness in the database.",
        "Verify webhook signatures, de-duplicate by provider event id, and process in provider order.",
        "Use the outbox pattern for outbound calls; never call third parties inside a database transaction.",
        "Add a reconciliation job that opens a case for every mismatch.",
      ],
      acceptance: [
        "A replayed request returns the original result and creates no duplicate.",
        "A replayed webhook changes nothing.",
        "Reconciliation finds zero unexplained differences on seeded data.",
      ],
      tests: ["Idempotent retry", "Webhook replay", "Signature failure", "Reconciliation mismatch"],
      done: "Money and external state can be trusted; retries are safe.",
    },
    {
      id: "phase-07",
      title: "Hardening",
      objective: "Close the P0 security controls and prove each one with evidence.",
      context: [`Target: OWASP ASVS ${risk.asvsLevel}; ${ctx.controls.filter((c) => c.priority === "P0").length} P0 controls.`],
      inputs: ["Security architecture", "Security checklist", "Threat model"],
      steps: [
        "Verify every P0 control and attach evidence to the checklist.",
        "Add rate limits to every state-changing and expensive endpoint.",
        "Configure backups with encryption and run a restore drill.",
        "Enable dependency, secret, and container scanning in CI.",
        "Review logs for PII leakage with a sampling exercise.",
      ],
      acceptance: ["Every P0 control has evidence.", "Restore completes within RTO.", "No PII in sampled logs."],
      tests: ["Control evidence review", "Load test with 429/503 behaviour", "Restore drill"],
      done: "Security is verified, not assumed.",
    },
    {
      id: "phase-08",
      title: "Quality: accessibility, performance, and E2E",
      objective: "Meet the accessibility and performance NFRs and cover critical journeys end to end.",
      context: ["Reference: testing strategy, frontend architecture budgets."],
      inputs: ["Testing strategy", "Non-functional requirements", "Screen inventory"],
      steps: [
        "Add axe-core checks to primary routes and fix all critical findings.",
        "Complete a keyboard-only pass and a screen-reader pass on the primary journey.",
        "Add Lighthouse CI budgets and fix regressions.",
        "Add E2E tests for each critical journey with stable selectors and isolated data.",
        "Add a load test for the read path with an explicit pass threshold.",
      ],
      acceptance: ["Zero critical axe findings.", "Budgets met.", "All critical journeys covered by E2E."],
      tests: ["axe on primary routes", "Lighthouse budget", "E2E suite", "k6 load threshold"],
      done: "The product is usable by everyone and fast enough to keep users.",
    },
    {
      id: "phase-09",
      title: "Observability and launch readiness",
      objective: "Make production diagnosable and rehearse the failure paths before real users arrive.",
      context: ["Reference: observability plan, deployment plan, incident response."],
      inputs: ["Observability and maintenance", "Deployment and operations", "Risk register"],
      steps: [
        "Instrument RED metrics per route and dashboards for health, security, business, and cost.",
        "Configure alerts with thresholds, runbook links, and a paging destination.",
        "Write and test the incident response runbook.",
        "Rehearse the rollback procedure in staging.",
        "Complete the production readiness checklist with evidence.",
      ],
      acceptance: ["Every alert fires in a drill.", "Rollback completes within target.", "Readiness checklist complete."],
      tests: ["Alert drill", "Rollback rehearsal", "Incident tabletop"],
      done: "The team can operate the system under pressure, not just deploy it.",
    },
  ];
}

export function codingPrompts(ctx: CoreContext): string {
  const phases = buildPhases(ctx);
  return joinSections([
    heading(`${ctx.intake.productName} — Staged Coding-Agent Prompts`, 1),
    `Use these prompts in order, one phase per agent session. Do not run phase N+1 until phase N's acceptance criteria have evidence. Each prompt is self-contained so it can be pasted into any coding agent with access to this package.`,
    section("Ground rules for the agent", [
      "1. Read the referenced documents in this package before writing code.",
      "2. Do not create fake backend functionality or placeholder behaviour presented as working.",
      "3. Do not weaken security, disable tests, or bypass validation to make something pass.",
      "4. Do not silently swallow errors; surface them with a correlation id and a recovery path.",
      "5. Stop and report at the end of each phase with: what was built, what was tested, what remains.",
    ].join("\n")),
    ...phases.map((phase) =>
      section(
        `${phase.id}: ${phase.title}`,
        [
          "```text",
          `ROLE\nAct as a senior full-stack engineer implementing one verified phase of ${escapeMd(ctx.intake.productName)}.`,
          "",
          `OBJECTIVE\n${phase.objective}`,
          "",
          `CONTEXT\n${phase.context.map((c) => `- ${c}`).join("\n")}`,
          "",
          `REQUIRED INPUTS (read first)\n${phase.inputs.map((i) => `- ${i}`).join("\n")}`,
          "",
          `IMPLEMENTATION STEPS\n${phase.steps.map((s, i) => `${i + 1}. ${s}`).join("\n")}`,
          "",
          `ACCEPTANCE CRITERIA\n${phase.acceptance.map((a) => `- ${a}`).join("\n")}`,
          "",
          `TESTS REQUIRED\n${phase.tests.map((t) => `- ${t}`).join("\n")}`,
          "",
          `DEFINITION OF DONE\n${phase.done}`,
          "",
          "CONSTRAINTS",
          "- Server-side validation and authorisation on every mutation.",
          "- No secrets in source or client bundles.",
          "- TypeScript strict; no `any` without a written justification.",
          "- Report blockers instead of guessing requirements.",
          "```",
        ].join("\n"),
        3,
      ),
    ),
  ]);
}

export function agentInstructions(ctx: CoreContext): string {
  return joinSections([
    heading(`AGENTS.md — Instructions for coding agents working on ${ctx.intake.productName}`, 1),
    `This file is the entry point for any AI coding agent working in this repository. Read it before touching code.`,
    section("Start here", ["1. `docs/01-project-brief.md`", "2. `docs/03-functional-requirements.md`", "3. `docs/10-security-architecture.md`", "4. `docs/16-coding-prompts.md` (pick the next unverified phase)."].join("\n")),
    section("Non-negotiables", [
      "- Deny by default: every new route declares a permission.",
      "- Every write validates input with a schema and runs in a transaction.",
      "- Every user-visible error has a code and a correlation id.",
      "- Money is integer minor units; never floats.",
      "- No `console.log` of user data; use the structured logger.",
      "- Tests accompany behaviour changes in the same commit.",
      "- If a requirement is ambiguous, write a question in the PR description instead of inventing behaviour.",
    ].join("\n")),
    section("Commands", ["```bash", "npm ci", "npm run dev", "npm run typecheck", "npm run test", "npm run verify", "```"].join("\n")),
    section("When you finish a phase", [
      "- Update the traceability matrix status.",
      "- Attach evidence to the security checklist for any control you implemented.",
      "- Summarise: built, tested, not done, and risks introduced.",
    ].join("\n")),
  ]);
}
