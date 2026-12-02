import type {
  Category,
  FunctionalRequirement,
  Gap,
  Intake,
  NfrRequirement,
  RiskAssessment,
} from "@/lib/domain/types";

/**
 * Requirement synthesis.
 *
 * Requirements are generated from the category's authored model plus the
 * intake answers. Every requirement is traceable to an input, which is what
 * makes the traceability matrix at the end of the blueprint meaningful.
 */

let counter = 0;
export function resetRequirementCounter(): void {
  counter = 0;
}
const nextId = (prefix: string): string => `${prefix}-${String(++counter).padStart(3, "0")}`;

const list = (items: string[]): string =>
  items.length === 0 ? "" : items.length === 1 ? items[0]! : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

export function generateRequirements(intake: Intake, category: Category): FunctionalRequirement[] {
  counter = 0;
  const reqs: FunctionalRequirement[] = [];
  const push = (r: Omit<FunctionalRequirement, "id">): void => {
    reqs.push({ id: nextId("FR"), ...r });
  };

  push({
    title: `Account access for ${intake.productName}`,
    statement: `The system shall authenticate users with ${list(intake.authMethods.map(prettyAuth))} and establish a revocable session scoped to the user's memberships.`,
    priority: "must",
    source: "Intake: authentication methods",
    acceptance: [
      "A valid credential issues a session with HttpOnly, Secure, SameSite cookies and a server-side expiry.",
      "Invalid credentials return a uniform error and are rate-limited per account and per IP.",
      "Sign-out revokes the session server-side; a stolen cookie no longer works.",
    ],
  });

  for (const role of category.roles.filter((r) => !r.staff)) {
    push({
      title: `${role.name} capabilities`,
      statement: `The system shall allow a ${role.name.toLowerCase()} to ${list(role.permissions.map(prettifyPermission))} and deny every other action by default.`,
      priority: "must",
      source: `Category model: ${category.name} roles`,
      acceptance: [
        `Permissions for ${role.name} are evaluated on the server for every request.`,
        `A negative test proves a ${role.name} cannot perform administrator actions.`,
      ],
    });
  }

  for (const journey of category.journeys) {
    push({
      title: `Journey: ${journey.name}`,
      statement: `The system shall support the "${journey.name}" journey where ${journey.steps.map((s) => `${s.actor.toLowerCase()} ${s.action.toLowerCase()}`).slice(0, 3).join("; ")}.`,
      priority: "must",
      source: `Category model: ${category.name} journeys`,
      acceptance: [
        `Each step in "${journey.name}" completes without a dead end or silent failure.`,
        `Failure at any step preserves the user's prior input and shows a recoverable error.`,
      ],
    });
  }

  if (intake.tenancy === "multi-tenant") {
    push({
      title: "Tenant isolation",
      statement:
        "The system shall scope every tenant-owned record by tenantId and reject any read or write whose authenticated membership does not match the record's tenant.",
      priority: "must",
      source: "Intake: multi-tenant",
      acceptance: [
        "A cross-tenant read attempt returns 404, not 403, so existence is not disclosed.",
        "An automated test creates two tenants and asserts that neither can access the other's records.",
        "Database row-level security policies back up the application-layer filter.",
      ],
    });
  }

  if (intake.payments !== "none") {
    push({
      title: "Payment state integrity",
      statement: `The system shall process ${intake.payments} payments through a hosted provider, resolve prices server-side, and record each successful charge exactly once using idempotency keys.`,
      priority: "must",
      source: "Intake: payment model",
      acceptance: [
        "Submitting the checkout twice with the same idempotency key creates one charge and one record.",
        "Webhook events are signature-verified and de-duplicated by provider event id.",
        "A failed payment leaves the order unpaid and the user able to retry without duplication.",
      ],
    });
  }

  if (intake.platform === "mobile" || intake.platform === "web-and-mobile") {
    push({
      title: "Mobile client security",
      statement:
        "The mobile client shall store session tokens in the platform keystore, pin certificate chains where the platform supports it, and handle offline and background states without losing user data.",
      priority: "must",
      source: "Intake: mobile platform",
      acceptance: [
        "Tokens are not written to logs, crash reports, or plain files.",
        "The app recovers from a lost connection without duplicating writes.",
        "Deep links validate their target and never accept an auth token in the URL.",
      ],
    });
  }

  for (const feature of intake.mustHaveFeatures) {
    push({
      title: `Requested capability: ${feature}`,
      statement: `The system shall provide "${feature}" with server-side validation, an empty state, an error state, and an audit record for any state change it performs.`,
      priority: "must",
      source: "Intake: must-have features",
      acceptance: [
        `"${feature}" has explicit loading, success, empty, error, and recovery states.`,
        `Writes are authorised server-side and covered by an integration test.`,
      ],
    });
  }

  if (intake.dataSensitivity === "sensitive" || intake.dataSensitivity === "regulated") {
    push({
      title: "Sensitive record access logging",
      statement:
        "The system shall record who accessed which sensitive record, when, and for what declared purpose, and expose that log to the privacy officer role.",
      priority: "must",
      source: "Intake: data sensitivity",
      acceptance: [
        "Every read of a sensitive record appends an access log entry.",
        "The access log cannot be edited or deleted through the application.",
        "Access reviews can export the log for the last 90 days.",
      ],
    });
  }

  if (intake.stage === "idea" || intake.stage === "mvp") {
    push({
      title: "Scope guardrails for first release",
      statement: `The system shall ship the following capabilities first: ${list(intake.mustHaveFeatures.length > 0 ? intake.mustHaveFeatures : category.featureHints)}; out-of-scope items (${list(intake.outOfScope.length > 0 ? intake.outOfScope : ["advanced analytics", "third-party integrations beyond those listed"])}) shall be visibly marked in the interface or deferred.`,
      priority: "should",
      source: "Intake: stage and scope",
      acceptance: [
        "No deferred capability appears as an enabled button without an explanation.",
        "The roadmap document lists deferred items with the reason for deferral.",
      ],
    });
  }

  push({
    title: "Audit trail for destructive actions",
    statement:
      "The system shall append an immutable audit entry for every create, update, delete, role change, export, and authentication event of consequence, including actor, target, timestamp, and request correlation id.",
    priority: "must",
    source: "Category model: compliance obligations",
    acceptance: [
      "An audit entry is written in the same transaction as the action it describes.",
      "The application database role cannot update or delete audit rows.",
      "Correlation ids link an audit entry to its request log line.",
    ],
  });

  push({
    title: "Error handling and recovery",
    statement:
      "The system shall return user-safe error messages, log a correlation id for every 5xx, and never expose stack traces, SQL, or internal identifiers to clients.",
    priority: "must",
    source: "Engineering standard",
    acceptance: [
      "A forced 500 shows a friendly page containing the correlation id.",
      "Searching production logs by that id reveals the underlying cause with PII redacted.",
      "Retries are possible without duplicating writes.",
    ],
  });

  push({
    title: "Data export and erasure",
    statement:
      "The system shall let an authorised user export their data in a machine-readable format and request erasure that completes within the stated retention window across primary storage, caches, and search indexes.",
    priority: "should",
    source: "Compliance baseline (GDPR/DPDP principles)",
    acceptance: [
      "Export produces a documented schema within 30 minutes for a typical dataset.",
      "An erasure request removes or anonymises records and records completion without retaining the deleted PII.",
      "Backups expire the erased record within the documented backup window.",
    ],
  });

  for (const edge of category.edgeCases.slice(0, 4)) {
    push({
      title: `Edge case: ${edge.slice(0, 70)}`,
      statement: `The system shall handle the scenario: ${edge}`,
      priority: "should",
      source: `Category model: ${category.name} edge cases`,
      acceptance: [`A test reproduces the scenario and asserts the described behaviour.`],
    });
  }

  return reqs;
}

function prettyAuth(method: Intake["authMethods"][number]): string {
  return {
    "email-password": "email and password",
    "social-oauth": "social OAuth",
    "magic-link": "email magic links",
    passkeys: "passkeys",
    "sso-saml": "enterprise SSO",
    "phone-otp": "phone OTP",
    none: "no authentication (public read-only)",
  }[method];
}

function prettifyPermission(permission: string): string {
  return permission
    .replace(/:read\.self$/, " read their own data")
    .replace(/:update\.self$/, " update their own data")
    .replace(/\*/g, " (all actions in scope)")
    .replace(/:/g, " ")
    .replace(/\./g, " ");
}

export function generateNfrs(intake: Intake, risk: RiskAssessment): NfrRequirement[] {
  const nfrs: NfrRequirement[] = [];
  let n = 0;
  const add = (r: Omit<NfrRequirement, "id">): void => {
    nfrs.push({ id: `NFR-${String(++n).padStart(3, "0")}`, ...r });
  };

  const growth = intake.scaleTarget === "growth" || intake.scaleTarget === "enterprise";

  add({
    category: "performance",
    statement: "Authenticated read endpoints shall respond quickly at the 95th percentile.",
    target: growth ? "p95 < 300 ms server time, excluding third-party calls" : "p95 < 500 ms server time",
    verification: "Load test with 2x expected concurrency in CI-staging and RUM field data in production.",
  });
  add({
    category: "performance",
    statement: "The primary user journey shall meet Core Web Vitals on mid-range mobile.",
    target: "LCP < 2.5 s, INP < 200 ms, CLS < 0.1 at p75 field data",
    verification: "Lighthouse CI budget on every PR plus monthly field-data review.",
  });
  add({
    category: "availability",
    statement: "The service shall be available for its primary read and write journeys.",
    target: risk.tier === "critical" || risk.tier === "high" ? "99.9% monthly, error budget 43 min" : "99.5% monthly",
    verification: "Synthetic checks every minute from two regions; monthly SLO report.",
  });
  add({
    category: "security",
    statement: "Security controls shall be verified against a defined assurance level.",
    target: `OWASP ASVS 5.0.0 ${risk.asvsLevel} baseline for the identified surface`,
    verification: "Control checklist mapped to ASVS ids, verified by tests or manual review; external test before launch.",
  });
  add({
    category: "privacy",
    statement: "Personal data shall be minimised, retained no longer than necessary, and erasable on request.",
    target: `Retention: PII ${intake.dataSensitivity === "regulated" ? "<= 7 years where law requires, otherwise 24 months" : "<= 24 months"}; erasure within 30 days`,
    verification: "Retention job unit tests, erasure integration test, and quarterly data inventory review.",
  });
  add({
    category: "accessibility",
    statement: "User-facing surfaces shall meet WCAG 2.2 AA.",
    target: "0 critical axe violations, keyboard-complete flows, visible focus, 4.5:1 contrast",
    verification: "axe-core in CI on key routes, manual keyboard and screen-reader pass per release.",
  });
  add({
    category: "reliability",
    statement: "Writes shall be idempotent and recoverable after a partial failure.",
    target: "No duplicate records on retry; every write has a correlation id",
    verification: "Fault-injection tests that kill the process mid-transaction and assert consistency.",
  });
  add({
    category: "operability",
    statement: "Every production incident shall be diagnosable from logs, metrics, and traces within 15 minutes.",
    target: "Structured JSON logs with correlation ids, RED metrics per route, trace sampling >= 10%",
    verification: "Game-day exercise: inject an error and measure time to root cause.",
  });
  add({
    category: "cost",
    statement: "Infrastructure and third-party spend shall be forecastable and capped.",
    target: intake.budgetBand === "minimal" ? "Budget alerts at 70% and 90%; hard stop at 100%" : "Budget alerts at 80%; weekly forecast review",
    verification: "Billing alerts configured in the provider; monthly variance review.",
  });
  if (intake.compliance.includes("wcag-aa") || categoryNeedsA11y(intake.categoryId)) {
    add({
      category: "accessibility",
      statement: "Accessibility conformance shall be documented and published.",
      target: "Public accessibility statement with known limitations and a feedback channel",
      verification: "Statement reviewed every release; feedback triaged within 10 business days.",
    });
  }

  return nfrs;
}

function categoryNeedsA11y(categoryId: string): boolean {
  return ["healthcare", "lms", "booking", "content-platform", "portfolio"].includes(categoryId);
}

export function findGaps(intake: Intake, category: Category, risk: RiskAssessment): Gap[] {
  const gaps: Gap[] = [];
  let g = 0;
  const add = (gap: Omit<Gap, "id">): void => {
    gaps.push({ id: `GAP-${String(++g).padStart(2, "0")}`, ...gap });
  };

  if (intake.oneLiner.length < 60) {
    add({
      kind: "missing-requirement",
      severity: "moderate",
      summary: "The product description is too short to derive success criteria.",
      detail: "A one-sentence description under 60 characters leaves the primary user, the problem, and the measurable outcome undefined.",
      recommendation: "Write one sentence covering: who the user is, the job they are doing, and how you will know it worked.",
      relatedRequirements: [],
    });
  }
  if (intake.mustHaveFeatures.length === 0) {
    add({
      kind: "assumption",
      severity: "moderate",
      summary: "No must-have features were listed; the category defaults are assumed.",
      detail: `The blueprint assumes the first release covers: ${category.featureHints.join(", ")}.`,
      recommendation: "Confirm or replace this assumption before development starts.",
      relatedRequirements: [],
    });
  }
  if (intake.dataSensitivity === "public" && category.id !== "portfolio" && category.id !== "content-platform") {
    add({
      kind: "contradiction",
      severity: "high",
      summary: "Data classified as public in a product that stores user accounts.",
      detail: "Any product with accounts stores at least credentials and profile data, which is personal data.",
      recommendation: "Reclassify as personal or sensitive and apply the matching controls.",
      relatedRequirements: [],
    });
  }
  if (intake.stage === "idea" && intake.budgetBand === "substantial") {
    add({
      kind: "assumption",
      severity: "low",
      summary: "A large budget is attached to an unvalidated idea.",
      detail: "Spending at the top band before validating demand is the most common cause of wasted build cost.",
      recommendation: "Fund a thin validation slice first; hold the rest pending evidence.",
      relatedRequirements: [],
    });
  }
  if (risk.tier === "critical" && intake.teamShape === "solo") {
    add({
      kind: "risk",
      severity: "critical",
      summary: "Critical-risk product planned with a single-person team.",
      detail: "Segregation of duties, independent review, and on-call rotation are not achievable by one person.",
      recommendation: "Identify an independent reviewer and a second operator before launch, or reduce scope.",
      relatedRequirements: [],
    });
  }
  if (intake.payments === "marketplace-payouts" && !intake.compliance.some((c) => c !== "none" && c !== "wcag-aa")) {
    add({
      kind: "missing-requirement",
      severity: "high",
      summary: "Marketplace payouts without a declared regulatory regime.",
      detail: "Operating seller funds usually triggers money-transmission, KYC, or facilitator obligations depending on jurisdiction.",
      recommendation: "Confirm who is merchant of record and which licences apply before building payouts.",
      relatedRequirements: [],
    });
  }
  for (const regime of intake.compliance) {
    if (regime === "pci-dss" && intake.payments === "none") {
      add({
        kind: "contradiction",
        severity: "low",
        summary: "PCI DSS selected but no payment model declared.",
        detail: "There is no card data to protect, so PCI scope should be zero.",
        recommendation: "Remove PCI DSS or add the payment model that brings card data into scope.",
        relatedRequirements: [],
      });
    }
  }
  if (intake.integrations.length > 6) {
    add({
      kind: "risk",
      severity: "moderate",
      summary: "More than six third-party integrations in the first release.",
      detail: "Each integration adds a failure mode, a credential to rotate, and a data-processing relationship.",
      recommendation: "Rank integrations by user value and defer the bottom third.",
      relatedRequirements: [],
    });
  }
  if (category.id === "healthcare" && !intake.compliance.includes("hipaa") && !intake.compliance.includes("gdpr")) {
    add({
      kind: "missing-requirement",
      severity: "high",
      summary: "Healthcare product without an explicit privacy regime.",
      detail: "Health data is special-category or protected data in every major jurisdiction.",
      recommendation: "Select the regimes that apply to your operating countries and document the data protection impact assessment.",
      relatedRequirements: [],
    });
  }

  add({
    kind: "assumption",
    severity: "low",
    summary: "Generated documents describe intent, not verified implementation.",
    detail: "This package is a plan. Passing these checklists does not demonstrate that a system is secure, compliant, or performant.",
    recommendation: "Treat every control as unverified until a test, review, or evidence artifact proves it in the built system.",
    relatedRequirements: [],
  });

  return gaps;
}
