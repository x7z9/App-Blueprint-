import type { Category, Intake, RiskAssessment, SecurityControl } from "@/lib/domain/types";

/**
 * Security control selection.
 *
 * Controls are authored and versioned in code. Each has an ASVS reference and
 * an evidence requirement so a reader knows what "done" looks like. Selection
 * is driven by the risk assessment and the intake answers.
 */

type ControlSeed = Omit<SecurityControl, "id">;

const IDENTITY: ControlSeed[] = [
  {
    control: "Enforce a password policy with breach checking and Argon2id storage",
    threat: "Credential stuffing and offline cracking after a database leak",
    category: "identity",
    priority: "P0",
    asvs: "V6.2.1 Password security",
    evidence: "Argon2id parameters recorded in config; breached-password check calls a k-anonymity range API; unit test for the policy.",
  },
  {
    control: "Offer passkeys or TOTP MFA and require it for privileged roles",
    threat: "Session takeover via phishing or credential reuse",
    category: "identity",
    priority: "P0",
    asvs: "V6.6 Authentication lifecycle / MFA",
    evidence: "MFA enrolment flow with recovery codes; admin role cannot be assigned without MFA; test asserting the block.",
  },
  {
    control: "Rate-limit authentication, recovery, and OTP endpoints per account and per IP",
    threat: "Brute force, credential stuffing, and SMS pumping fraud",
    category: "identity",
    priority: "P0",
    asvs: "V2.2 Anti-automation",
    evidence: "Rate-limit configuration in middleware plus a load test proving 429 responses and uniform timing.",
  },
  {
    control: "Issue sessions with HttpOnly, Secure, SameSite cookies and rotate on privilege change",
    threat: "Session fixation and XSS-based token theft",
    category: "identity",
    priority: "P0",
    asvs: "V7.1 Session management",
    evidence: "Cookie attribute assertions in tests; session id changes after sign-in and privilege elevation.",
  },
];

const ACCESS: ControlSeed[] = [
  {
    control: "Authorise every request server-side against the authenticated membership",
    threat: "IDOR and broken access control",
    category: "access",
    priority: "P0",
    asvs: "V8.2 Operation-level authorization",
    evidence: "Central authorisation helper with deny-by-default; route coverage report; negative tests per role.",
  },
  {
    control: "Enforce tenant isolation in the data-access layer and with row-level security",
    threat: "Cross-tenant data leakage",
    category: "access",
    priority: "P0",
    asvs: "V8.3 Data-level authorization",
    evidence: "Repository helper that throws without tenant context; RLS policies exported as migration; two-tenant integration test.",
  },
  {
    control: "Apply least privilege to service accounts, database roles, and CI tokens",
    threat: "Lateral movement after a component compromise",
    category: "access",
    priority: "P1",
    asvs: "V15.1 Secure architecture",
    evidence: "Role inventory with owners and scopes; quarterly access review record.",
  },
  {
    control: "Require step-up authentication and a cooling period for high-impact changes",
    threat: "Account takeover leading to payout diversion or data export",
    category: "access",
    priority: "P1",
    asvs: "V2.3 Business logic security",
    evidence: "Beneficiary and email-change flows challenged with re-auth; 24-hour notification of the change.",
  },
];

const DATA: ControlSeed[] = [
  {
    control: "Encrypt data in transit and at rest; encrypt the most sensitive fields at the application layer",
    threat: "Snapshot leakage and interception",
    category: "data",
    priority: "P0",
    asvs: "V1.12 Sensitive data protection",
    evidence: "TLS configuration check; envelope-encryption service with key rotation; field-level encryption tests.",
  },
  {
    control: "Keep secrets in a managed secret store and load them server-side only",
    threat: "Key exposure through source control or client bundles",
    category: "data",
    priority: "P0",
    asvs: "V13.1 Secrets management",
    evidence: "Secret scanning in CI, no secrets in the client bundle (bundle scan), rotation runbook.",
  },
  {
    control: "Redact PII and secrets from logs, traces, and error reports",
    threat: "Sensitive data disclosure through observability tooling",
    category: "data",
    priority: "P0",
    asvs: "V16.3 Log protection",
    evidence: "Logger redaction allow-list with tests; sample log review; error-report scrubbing verified.",
  },
  {
    control: "Define retention, deletion, and purge jobs with completion evidence",
    threat: "Indefinite retention breaching minimisation duties",
    category: "data",
    priority: "P1",
    asvs: "V1.12.3 Data retention",
    evidence: "Retention schedule per entity; job logs with counts; erasure request test across primary store, cache, and search.",
  },
];

const INPUT: ControlSeed[] = [
  {
    control: "Validate all input against a strict schema at the trust boundary",
    threat: "Injection, type confusion, and malformed state",
    category: "input",
    priority: "P0",
    asvs: "V2.1 Input validation",
    evidence: "Schema validation on every route handler with 400 responses; fuzz tests for the parser.",
  },
  {
    control: "Use parameterised queries and never build SQL from strings",
    threat: "SQL injection",
    category: "input",
    priority: "P0",
    asvs: "V1.2.1 SQL injection prevention",
    evidence: "ORM/query builder with bound parameters; static analysis rule enabled; injection attempt test.",
  },
  {
    control: "Encode output by context and enforce a strict Content-Security-Policy with nonces",
    threat: "Cross-site scripting",
    category: "input",
    priority: "P0",
    asvs: "V1.1 Output encoding",
    evidence: "Framework escaping verified; CSP header with nonce and no unsafe-inline; XSS payload regression tests.",
  },
  {
    control: "Validate and re-encode uploads, cap size, and serve from a separate origin",
    threat: "Malware distribution and image-parser exploits",
    category: "input",
    priority: "P1",
    asvs: "V5 File handling",
    evidence: "MIME sniffing, dimension caps, virus scan result stored, no original filenames, Content-Disposition attachment.",
  },
  {
    control: "Set strict anti-CSRF protections on state-changing requests",
    threat: "Cross-site request forgery",
    category: "input",
    priority: "P1",
    asvs: "V3.1 CSRF",
    evidence: "SameSite cookies plus origin checks on mutations; CSRF test in the integration suite.",
  },
];

const INFRA: ControlSeed[] = [
  {
    control: "Add security headers: HSTS, nosniff, frame-ancestors, referrer policy, permissions policy",
    threat: "Clickjacking, MIME sniffing, and referrer leakage",
    category: "infrastructure",
    priority: "P0",
    asvs: "V9.1 Security headers",
    evidence: "Header assertions in an automated test against a running build; report-only CSP graduation to enforce.",
  },
  {
    control: "Pin dependencies, scan them, and generate an SBOM per release",
    threat: "Supply-chain compromise",
    category: "infrastructure",
    priority: "P1",
    asvs: "V15.2 Dependency management",
    evidence: "Lockfile committed, Dependabot/renovate alerts triaged, SBOM attached to the release.",
  },
  {
    control: "Run a hardened, minimal production image as a non-root user",
    threat: "Container escape and privilege escalation",
    category: "infrastructure",
    priority: "P1",
    asvs: "V15.1 Secure architecture",
    evidence: "Dockerfile review, read-only filesystem, dropped capabilities, image scan report.",
  },
  {
    control: "Protect state-changing endpoints from abusive automation with layered rate limits",
    threat: "Denial of service and cost exhaustion",
    category: "infrastructure",
    priority: "P1",
    asvs: "V2.2 Anti-automation",
    evidence: "Per-route token buckets, queue caps, load test showing graceful 429/503 instead of collapse.",
  },
];

const OPERATIONS: ControlSeed[] = [
  {
    control: "Write append-only audit logs for security-relevant actions and ship them off-host",
    threat: "Repudiation and undetected compromise",
    category: "operations",
    priority: "P0",
    asvs: "V16.1 Logging",
    evidence: "Audit table with insert-only permissions; log pipeline to an immutable sink; retention policy.",
  },
  {
    control: "Configure alerting for authentication anomalies, error spikes, and authorisation denials",
    threat: "Slow detection of an active attack",
    category: "operations",
    priority: "P1",
    asvs: "V16.4 Alerting",
    evidence: "Alert catalogue with thresholds and runbook links; a fired test alert each quarter.",
  },
  {
    control: "Maintain tested backups with documented RTO/RPO and restore drills",
    threat: "Permanent data loss",
    category: "operations",
    priority: "P0",
    asvs: "V15.3 Backup and recovery",
    evidence: "Automated backups, encryption at rest, quarterly restore test recorded with duration and row counts.",
  },
  {
    control: "Keep an incident response runbook with roles, contacts, and notification duties",
    threat: "Disorganised breach response and missed legal deadlines",
    category: "operations",
    priority: "P1",
    asvs: "V16 Security logging and error handling",
    evidence: "Runbook reviewed per quarter; tabletop exercise notes; breach notification timeline documented per regime.",
  },
];

const AI: ControlSeed[] = [
  {
    control: "Treat model output as untrusted: validate against a schema and render safely",
    threat: "Insecure output handling and stored XSS via generated content",
    category: "ai",
    priority: "P0",
    asvs: "V1.1 Output encoding",
    evidence: "Schema validation of every generation; markdown sanitised with an allow-list; injection regression suite.",
  },
  {
    control: "Delimit retrieved content and never let data become instructions",
    threat: "Prompt injection through documents or user content",
    category: "ai",
    priority: "P0",
    asvs: "V2.1 Input validation",
    evidence: "Prompt template with explicit data fences, injection classifier telemetry, and an adversarial eval set in CI.",
  },
  {
    control: "Constrain tool use with least privilege and explicit human approval for writes",
    threat: "Excessive agency causing real-world side effects",
    category: "ai",
    priority: "P0",
    asvs: "V8.2 Operation-level authorization",
    evidence: "Tool registry with scope per tool; approval step logged with arguments; deny-list enforced server-side.",
  },
  {
    control: "Enforce per-request token ceilings and per-tenant budgets before dispatch",
    threat: "Cost exhaustion through abuse or orchestration loops",
    category: "ai",
    priority: "P1",
    asvs: "V2.3 Business logic security",
    evidence: "Pre-flight token estimate, budget ledger, hard stop tested, and alert at 80%.",
  },
];

const GROUPS: Record<SecurityControl["category"], ControlSeed[]> = {
  identity: IDENTITY,
  access: ACCESS,
  data: DATA,
  input: INPUT,
  infrastructure: INFRA,
  operations: OPERATIONS,
  ai: AI,
};

export function generateControls(intake: Intake, category: Category, risk: RiskAssessment): SecurityControl[] {
  const selected: ControlSeed[] = [];

  const wantsAI = category.id === "ai-app" || intake.mustHaveFeatures.some((f) => /ai|llm|model|assistant|chat/i.test(f));

  const order: SecurityControl["category"][] = wantsAI
    ? ["access", "identity", "input", "data", "ai", "infrastructure", "operations"]
    : ["access", "identity", "input", "data", "infrastructure", "operations"];

  for (const group of order) {
    const seeds = GROUPS[group];
    selected.push(...seeds);
  }

  // Risk-scaled additions for regulated or high-risk work.
  if (intake.dataSensitivity === "regulated" || risk.tier === "critical") {
    selected.unshift({
      control: "Commission an independent security assessment before launch and after major changes",
      threat: "Unknown unknowns that internal review misses",
      category: "operations",
      priority: "P0",
      asvs: "V15 Secure coding and architecture",
      evidence: "Scope document, tester report, remediation tracking, and retest evidence.",
    });
    selected.push({
      control: "Maintain a threat model reviewed whenever the architecture changes",
      threat: "New attack paths introduced by feature growth",
      category: "operations",
      priority: "P1",
      asvs: "V1.1 Secure design",
      evidence: "STRIDE model in the repository with data-flow diagrams, reviewed in the pull request that changes architecture.",
    });
  }

  if (intake.payments !== "none") {
    selected.push({
      control: "Keep card data out of your systems with hosted payment fields",
      threat: "PCI scope expansion and card-data breach",
      category: "data",
      priority: "P0",
      asvs: "V1.12 Sensitive data protection",
      evidence: "No PAN fields in the schema or logs; SAQ eligibility documented; provider attestation on file.",
    });
  }

  if (intake.compliance.includes("hipaa") || intake.compliance.includes("gdpr") || intake.compliance.includes("dpdp")) {
    selected.push({
      control: "Record consent with purpose, version, timestamp, and evidence, and honour withdrawal",
      threat: "Unlawful processing and inability to prove a lawful basis",
      category: "data",
      priority: "P0",
      asvs: "V1.12.2 Privacy",
      evidence: "Consent table with policy versions, withdrawal path tested, and export of consent history.",
    });
  }

  return selected.map((seed, index) => ({ id: `SC-${String(index + 1).padStart(2, "0")}`, ...seed }));
}
