import type {
  Category,
  EntityDef,
  MetricDef,
  RoleDef,
  ThreatDef,
} from "@/lib/domain/types";

/**
 * Shared building blocks for the category library.
 *
 * Every artefact here is authored (not model-generated) so the generated
 * package is deterministic, reviewable in diffs, and citable in tests.
 */

export const ASVS_NOTE =
  "Requirement references use OWASP ASVS 5.0.0 chapter/section numbering. Confirm exact wording against the published CSV before using these as audit evidence.";

export const auditLogEntity: EntityDef = {
  id: "audit_logs",
  name: "AuditLog",
  purpose: "Append-only record of security-relevant actions used for forensics and compliance evidence.",
  fields: [
    { name: "id", type: "uuid", note: "primary key" },
    { name: "actorId", type: "uuid | null", note: "null for system actions", indexed: true },
    { name: "actorType", type: "enum(user, service, anonymous)" },
    { name: "action", type: "string(80)", note: "verb.noun, e.g. invoice.void", indexed: true },
    { name: "targetType", type: "string(60)" },
    { name: "targetId", type: "string(120)", indexed: true },
    { name: "ipHash", type: "string(64)", note: "salted hash, never the raw IP", sensitive: true },
    { name: "userAgentFamily", type: "string(40)" },
    { name: "metadata", type: "jsonb", note: "no secrets, no free-text PII" },
    { name: "createdAt", type: "timestamptz", indexed: true },
  ],
  relations: [{ to: "users", type: "1:N", note: "optional actor reference; retained after user deletion" }],
};

export const notificationEntity: EntityDef = {
  id: "notifications",
  name: "Notification",
  purpose: "Outbox row that guarantees at-least-once delivery of email, push, or in-app messages.",
  fields: [
    { name: "id", type: "uuid" },
    { name: "userId", type: "uuid", indexed: true },
    { name: "channel", type: "enum(email, push, in_app, sms)" },
    { name: "template", type: "string(80)" },
    { name: "payload", type: "jsonb", note: "rendered with escaping; no raw HTML" },
    { name: "status", type: "enum(queued, sent, failed, suppressed)", indexed: true },
    { name: "attempts", type: "smallint", note: "capped retries with exponential backoff" },
    { name: "scheduledFor", type: "timestamptz" },
    { name: "dedupeKey", type: "string(120)", note: "unique per user+template+business key" },
  ],
  relations: [{ to: "users", type: "1:N" }],
};

export const baseThreat = (
  id: string,
  stride: ThreatDef["stride"],
  asset: string,
  threat: string,
  control: string,
  asvs: string,
  severity: ThreatDef["severity"] = "moderate",
): ThreatDef => ({ id, stride, asset, threat, control, asvs, severity });

export const commonThreats: ThreatDef[] = [
  baseThreat(
    "T-BF",
    "Spoofing",
    "Sign-in endpoint",
    "Credential stuffing and password spraying against email/password sign-in.",
    "Per-account and per-IP rate limits, breached-password checks, MFA for privileged roles, uniform error messages and response timing.",
    "V6 Authentication",
    "high",
  ),
  baseThreat(
    "T-SESSION",
    "Spoofing",
    "Session cookies",
    "Session fixation or theft through insecure cookie flags or long-lived tokens.",
    "HttpOnly, Secure, SameSite=Lax cookies; rotate the session id on privilege change; absolute and idle expiry; server-side revocation list.",
    "V7 Session Management",
    "high",
  ),
  baseThreat(
    "T-IDOR",
    "Elevation of privilege",
    "Tenant data",
    "Insecure direct object reference: a user changes an id in a URL and reads another tenant's row.",
    "Authorise every read and write server-side against the owning tenant; never trust client-supplied tenant ids; deny-by-default policy plus negative tests.",
    "V8 Authorization",
    "high",
  ),
  baseThreat(
    "T-XSS",
    "Tampering",
    "Rendered user content",
    "Stored cross-site scripting through names, comments, or uploaded metadata.",
    "Context-aware output encoding, strict CSP with nonces, sanitise rich text with an allow-list, disable dangerous URL schemes.",
    "V1 Encoding and Sanitization",
    "high",
  ),
  baseThreat(
    "T-INJ",
    "Tampering",
    "Database and APIs",
    "SQL or command injection via unparameterised queries or shell interpolation.",
    "Parameterised queries only, schema validation at the boundary, no shell calls built from user input, least-privilege database role.",
    "V1.2 Injection Prevention",
    "critical",
  ),
  baseThreat(
    "T-EXPORT",
    "Information disclosure",
    "Bulk exports",
    "Mass data exfiltration by an authenticated but malicious or compromised account.",
    "Export quotas, step-up authentication for bulk export, watermarking, anomaly alerting, and audit entries for every export.",
    "V16 Security Logging and Error Handling",
    "high",
  ),
  baseThreat(
    "T-DOS",
    "Denial of service",
    "Expensive endpoints",
    "Expensive search, report, or generation endpoints saturated by scripted traffic.",
    "Token-bucket rate limits per identity and route, query cost ceilings, pagination caps, cacheable reads, circuit breakers.",
    "V2 Validation and Business Logic",
    "moderate",
  ),
  baseThreat(
    "T-DEP",
    "Tampering",
    "Build pipeline",
    "Compromised dependency or unpinned transitive package ships malicious code.",
    "Lockfile review, automated dependency scanning, pin and verify integrity, SBOM per release, restricted registry scope, least-privilege CI tokens.",
    "V15 Secure Coding and Architecture",
    "high",
  ),
];

export const statusField = {
  name: "status",
  type: "enum",
  note: "state machine enforced server-side; illegal transitions rejected",
  indexed: true,
} as const;

export const timestamps = [
  { name: "createdAt", type: "timestamptz", note: "server-set" },
  { name: "updatedAt", type: "timestamptz", note: "server-set, optimistically locked" },
  { name: "deletedAt", type: "timestamptz | null", note: "soft delete; hard purge scheduled by retention policy" },
] as const;

export const commonMetrics: MetricDef[] = [
  { name: "Availability (monthly)", target: ">= 99.9% of successful requests excluding planned maintenance", source: "synthetic monitor + uptime provider" },
  { name: "Error rate", target: "< 0.5% of requests return 5xx over 5 minutes", source: "application metrics" },
  { name: "Server p95 latency", target: "< 400 ms for authenticated read APIs", source: "APM / structured logs" },
  { name: "Security events triaged", target: "100% of P1 alerts acknowledged within 30 minutes", source: "alerting platform audit" },
];

export const defineCategory = (category: Category): Category => category;

/** Roles reused where the product shape is similar. */
export const endUser: RoleDef = {
  id: "user",
  name: "End user",
  description: "Authenticated customer or member who uses the product's primary workflow.",
  permissions: ["profile:read.self", "profile:update.self", "session:revoke.self"],
};

export const support: RoleDef = {
  id: "support",
  name: "Support agent",
  description: "Staff who assist customers; can view limited account data but never sensitive records.",
  permissions: [
    "user:read.limited",
    "ticket:update",
    "audit:read.limited",
    "refund:request",
  ],
  staff: true,
};

export const admin: RoleDef = {
  id: "admin",
  name: "Administrator",
  description: "Tenant administrator who manages members, billing, and configuration. Not a superuser.",
  permissions: [
    "member:invite",
    "member:remove",
    "role:assign",
    "settings:update",
    "billing:manage",
    "audit:read",
  ],
};

export const owner: RoleDef = {
  id: "owner",
  name: "Owner",
  description: "Accountable human for the tenant. Required for destructive or irreversible actions.",
  permissions: ["tenant:delete", "billing:manage", "member:*", "settings:*", "export:create"],
};

export const provider: RoleDef = {
  id: "provider",
  name: "Service provider",
  description: "External supplier or contractor with a narrowly scoped view of their own work only.",
  permissions: ["own-work:read", "own-work:update", "document:upload.own"],
  staff: true,
};

export const platformOps: RoleDef = {
  id: "platform-ops",
  name: "Platform operator",
  description: "Vendor-side operations. Break-glass access is time-boxed, justified, recorded, and reviewed.",
  permissions: ["platform:read.health", "platform:impersonate.with-consent-and-audit"],
  staff: true,
};
