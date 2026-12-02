import type { RiskAssessment, SecurityControl } from "@/lib/domain/types";
import { ASVS_NOTE, auditLogEntity } from "@/lib/domain/categories/base";
import { bullets, callout, checklist, code, heading, joinSections, mermaid, section, table } from "@/lib/generator/markdown";
import type { CoreContext } from "./core";

/**
 * Security documents: the control matrix, the verification checklist with
 * evidence requirements, and a secure-configuration reference.
 */

export function securityDocument(ctx: CoreContext): string {
  const { controls, risk, intake } = ctx;
  return joinSections([
    heading(`${intake.productName} — Security Architecture and Controls`, 1),
    callout("important", `Target: OWASP ASVS 5.0.0 ${risk.asvsLevel}. Risk score ${risk.score}/100 (${risk.tier}). ${ASVS_NOTE}`),
    section("Threat model summary", mermaid([
      "flowchart LR",
      "    Attacker[Attacker] -->|spoof / inject| Edge[Edge]",
      "    Attacker -->|stuff credentials| Auth[Auth]",
      "    Insider[Insider] -->|over-broad access| Data[(Data)]",
      "    Edge --> Auth2[Auth] --> App[App]",
      "    App --> Data",
      "    App --> Ext[Third parties]",
      "    subgraph Trust boundary",
      "      App",
      "      Data",
      "    end",
    ])),
    section(
      "Control matrix",
      table(
        ["ID", "Control", "Priority", "ASVS", "Threat addressed", "Evidence required"],
        controls.map((c) => [c.id, c.control, c.priority, c.asvs, c.threat, c.evidence]),
      ),
    ),
    section(
      "Defence in depth",
      bullets([
        "Edge: TLS, HSTS, rate limits, bot mitigation, WAF rules for known exploit patterns.",
        "Application: authentication, authorisation, schema validation, output encoding.",
        "Data: least-privilege roles, row-level security, field encryption, encrypted backups.",
        "Operational: audit logging off-host, alerting, break-glass with review, tested restores.",
      ]),
    ),
    section("Secret handling", bullets([
      "Secrets are injected at runtime from a managed store, never committed, never in client bundles.",
      "A per-environment secret is distinct; staging keys cannot act on production resources.",
      "Rotation runbook with a tested dual-key period for provider webhooks.",
      "CI runs secret scanning on every push and blocks on findings.",
    ])),
    section("Security headers reference", code("text", `Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-<random>'; style-src 'self' 'nonce-<random>'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()${intake.platform === "web" ? "" : ""}`)),
  ]);
}

export function securityChecklist(ctx: CoreContext): string {
  const { controls, risk } = ctx;
  return joinSections([
    heading(`${ctx.intake.productName} — Security Verification Checklist`, 1),
    `Tick a control only when the evidence exists. An untested control is an unverified assumption.`,
    section(
      "Controls to verify",
      checklist(controls.map((c) => ({ text: `${c.id} ${c.control}`, meta: `${c.asvs} — evidence: ${c.evidence}` }))),
    ),
    section("OWASP verify pass", table(["Area", "Test method", "Pass condition"], [
      ["Authentication", "Automated + manual session tests", "No bypass, uniform errors, rate limited"],
      ["Authorisation", "Role matrix negative tests", "Zero unauthorised successes"],
      ["Injection", "SAST + fuzz + manual payloads", "No query or command built from input"],
      ["XSS", "Stored payload suite + CSP", "No execution; CSP has no unsafe-inline"],
      ["CSRF", "Cross-origin POST test", "Rejected with 403"],
      ["File upload", "Malicious file suite", "Blocked, re-encoded, isolated serving"],
      ["Secrets", "Bundle scan + git history scan", "No secrets present"],
      ["Logging", "Log injection + redaction tests", "No PII, no forged lines"],
      ["Dependencies", "SCA report", "No high/critical advisories unpatched"],
    ])),
    section("Pre-launch gates", checklist([
      { text: `All P0 controls verified at ASVS ${risk.asvsLevel}.`, meta: "evidence attached" },
      { text: "External penetration test completed and findings retested.", meta: "high/critical risk" },
      { text: "Backup restore demonstrated.", meta: "RTO/RPO met" },
      { text: "Incident response contacts tested with a drill alert.", meta: "on-call" },
      { text: "Data retention jobs verified in production-like data.", meta: "privacy" },
    ])),
    callout("warning", "Passing this checklist is not a certification. Independent review is required for regulated or high-risk products."),
  ]);
}

export function auditLogDesign(ctx: CoreContext): string {
  return joinSections([
    heading(`${ctx.intake.productName} — Audit Logging Design`, 1),
    `Audit events are the accountability layer. They are written in the same transaction as the action, cannot be edited by the application role, and are shipped off-host within seconds.`,
    section("Recorded events", table(["Event", "Actor", "Data captured", "Retention"], [
      ["Authentication success/failure", "User or anonymous", "Method, IP hash, user agent family, correlation id", "12 months"],
      ["Authorisation denial", "User", "Permission, target resource id, route", "12 months"],
      ["Role and membership change", "Admin", "Before/after role, target user, reason", "7 years"],
      ["Sensitive record access", "Staff", "Record id, purpose, justification", "7 years (regulated)"],
      ["Export or bulk download", "User", "Filters, row count, format", "7 years"],
      ["Configuration change", "Admin", "Key, previous value hash, new value hash", "7 years"],
      ["Break-glass access", "Staff", "Justification, approver, duration", "7 years"],
    ])),
    section("Schema", table(["Field", "Type", "Purpose"], auditLogEntity.fields.map((f) => [f.name, f.type, f.note ?? ""]))),
    section("Pipeline", mermaid([
      "flowchart LR",
      "    App[App transaction] -->|insert| Table[(audit_events)]",
      "    Table -->|CDC / tailer| Queue[[Log pipeline]]",
      "    Queue --> Sink[(Immutable sink)]",
      "    Sink --> SIEM[SIEM / alerts]",
      "    Table -.->|read only via policy console| App",
    ].join("\n"))),
    section("Rules", bullets([
      "Application role has INSERT and SELECT only on the audit table; no UPDATE or DELETE.",
      "PII is hashed or omitted; free-text justification is the only user-authored field and is length-capped.",
      "Clock skew is tolerated up to 60 seconds; the database server timestamp is authoritative.",
      "Log injection is prevented by encoding user values as JSON strings.",
      "Alerting watches for gaps in the pipeline (no events for 10 minutes during business hours).",
    ])),
  ]);
}
