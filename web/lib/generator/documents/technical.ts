import type { Category, EntityDef, Intake, RiskAssessment } from "@/lib/domain/types";
import { ASVS_NOTE } from "@/lib/domain/categories/base";
import { bullets, callout, checklist, code, escapeMd, heading, joinSections, mermaid, section, table } from "@/lib/generator/markdown";
import type { CoreContext } from "./core";

/**
 * Technical documents: architecture, data model, ERD, API contracts, auth,
 * threat model, privacy, accessibility, performance, testing, deployment,
 * observability, and maintenance.
 */

const platformStack = (platform: Intake["platform"]): string[][] => {
  const web = [
    ["Web front end", "Next.js (App Router) with React Server Components", "Streaming HTML for crawlability and fast first paint; server-only data access by default."],
    ["Styling", "Tailwind CSS with a tokenised design system", "Consistent spacing, type scale, and accessible contrast pairs."],
    ["Validation", "Zod schemas shared by client and server", "One schema per boundary; the server always re-validates."],
  ];
  const mobile = [
    ["Mobile client", "React Native (Expo) or native Swift/Kotlin depending on device-specific requirements", "Shared domain types with the web app; platform keystore for credentials."],
    ["Offline", "Local database with an outbox queue", "Predictable retries and conflict resolution when connectivity returns."],
  ];
  if (platform === "web") return web;
  if (platform === "mobile") return mobile;
  return [...web, ...mobile];
};

export function frontendArchitecture(ctx: CoreContext): string {
  const { intake, category } = ctx;
  return joinSections([
    heading(`${intake.productName} — Frontend Architecture`, 1),
    section("Stack decisions", table(["Layer", "Choice", "Why"], platformStack(intake.platform))),
    section(
      "Component architecture",
      bullets([
        "Route segments own data fetching; leaf components are presentational and testable in isolation.",
        "Server Components by default. `use client` is justified per file with a comment explaining the interactivity need.",
        "Design system primitives (Button, Field, Dialog, Toast) are the only way to render UI; no ad-hoc styles.",
        "Every async boundary has a Suspense fallback sized to the final layout to avoid cumulative layout shift.",
      ]),
    ),
    section(
      "State management",
      table(
        ["Kind of state", "Where it lives", "Rule"],
        [
          ["Server data", "Server Components / request cache", "Never mirrored into global client state by hand."],
          ["URL state", "Search params", "Filters, tabs, and pagination are shareable and survive refresh."],
          ["Form state", "Local component state plus a server action", "Optimistic UI only where the server rejects cleanly."],
          ["Session", "HttpOnly cookie", "Never readable by client JavaScript."],
        ],
      ),
    ),
    section("Loading, empty, error, and recovery states", bullets([
      "Skeleton components mirror the real layout (same heights) to keep CLS below 0.1.",
      "Empty states explain the cause and offer the primary next action.",
      "Errors surface a correlation id and a retry that preserves user input.",
      "A route-level error boundary prevents one failing widget from blanking the page.",
      "Offline banners appear within 2 seconds of connectivity loss and clear automatically.",
    ])),
    section("Accessibility requirements", bullets([
      "Keyboard-operable everything, with a visible focus ring that meets 3:1 non-text contrast.",
      "Semantic landmarks and one `h1` per page; headings never skipped.",
      "Form fields have persistent labels, described error text, and `aria-describedby` links.",
      "Live regions announce async results without stealing focus.",
      "Respect `prefers-reduced-motion`; no animation is required to complete a task.",
      `Run axe-core on ${category.screens.length} key routes in CI.`,
    ])),
    section("Performance budget", table(["Metric", "Budget", "Enforcement"], [
      ["JS shipped to the primary route", "<= 180 KB compressed", "Bundle analysis in CI with a failing threshold"],
      ["LCP (p75, mobile)", "< 2.5 s", "Lighthouse CI and RUM"],
      ["INP (p75)", "< 200 ms", "RUM with alerting"],
      ["CLS (p75)", "< 0.1", "Layout reservations plus RUM"],
    ])),
  ]);
}

export function backendArchitecture(ctx: CoreContext): string {
  const { intake } = ctx;
  const flow = mermaid([
    "flowchart LR",
    "    Client[Client] -->|HTTPS| Edge[Edge / CDN]",
    "    Edge --> App[Application server]",
    "    App --> Auth[Auth service]",
    "    App --> DB[(Primary database)]",
    "    App --> Cache[(Cache)]",
    "    App --> Queue[[Job queue]]",
    "    Queue --> Worker[Worker]",
    "    Worker --> DB",
    "    Worker --> Ext[Third-party APIs]",
    "    App --> Obs[Logs / metrics / traces]",
  ]);
  return joinSections([
    heading(`${intake.productName} — Backend Architecture`, 1),
    section("System shape", flow),
    `Start with a modular monolith. Every module owns its tables and exposes a typed service interface; modules communicate through those interfaces or domain events, never by reaching into each other's tables. Split a module into a service only when a measured constraint demands it.`,
    section(
      "Module boundaries",
      table(["Module", "Owns", "Public interface"], [
        ["identity", "users, credentials, sessions, MFA", "authenticate, currentMembership, revokeSession"],
        ["access", "roles, memberships, invitations", "can(actor, permission, resource), invite, assignRole"],
        ["core domain", `the ${ctx.category.name.toLowerCase()} entities in the data model`, "typed commands and queries per aggregate"],
        ["billing", "plans, subscriptions, entitlements", "entitlementsFor(tenant), applyProviderEvent"],
        ["notifications", "outbox, templates, preferences", "enqueue(template, recipient, payload)"],
        ["audit", "append-only event log", "record(event)"],
      ]),
    ),
    section("Request pipeline (in order)", bullets([
      "TLS termination and canonical-host redirect.",
      "Security headers including a nonce-based CSP.",
      "Request id assignment and structured log context.",
      "Rate limiting by identity and route class.",
      "Authentication: resolve session, reject expired or revoked sessions.",
      "Authorisation: permission check against the resolved membership.",
      "Schema validation: parse body, params, and query; reject unknown keys.",
      "Handler execution inside a transaction for writes.",
      "Audit event written in the same transaction.",
      "Typed response with cache headers set explicitly.",
    ])),
    section("Consistency and transactions", bullets([
      "Writes that touch more than one row are transactional; partial writes are never accepted.",
      "External calls are never inside a database transaction; use the outbox pattern and a worker.",
      "Every state-changing request accepts an idempotency key; replay returns the original result.",
      "Optimistic concurrency with a version column for editable aggregates.",
    ])),
    section("Background jobs", table(["Job", "Trigger", "Failure handling"], [
      ["Outbox delivery", "Interval / event", "Exponential backoff with jitter; poison messages to a dead-letter store with alerts."],
      ["Retention purge", "Nightly", "Idempotent, batched, dry-run mode, and a completion record."],
      ["Reconciliation", "Hourly/daily", "Differences open a case; never auto-adjust balances without review."],
      ["Webhook processing", "Provider callback", "Signature verified, event de-duplicated, retried by provider semantics."],
    ])),
    callout("warning", "Do not add a second write path that bypasses the module interfaces. Hidden write paths are where invariant bugs live."),
  ]);
}

export function dataModel(ctx: CoreContext): string {
  const { category, intake } = ctx;
  return joinSections([
    heading(`${intake.productName} — Data Model`, 1),
    `Types use PostgreSQL notation. Every table carries a tenant or owner key, created/updated timestamps, and a soft-delete column where regulatory retention requires it.`,
    section("Entity relationship diagram", erd(category.entities)),
    ...category.entities.map((entity) => entitySection(entity)),
    section("Cross-cutting data conventions", bullets([
      "Primary keys are UUID v7 (time-ordered) to keep index locality without leaking sequence volume.",
      "Money is `integer`/`bigint` minor units plus an ISO-4217 currency column; never floating point.",
      "Enums are enforced with a database `CHECK` or a lookup table, not free-text strings.",
      "Every foreign key has an index; every unique business key has a unique constraint.",
      "Soft-deleted rows are excluded by default in the query layer, not by remembering to add a filter.",
      "Personal data fields are listed in the privacy assessment and tagged in code with `@pii` for scanning.",
      "Migrations are forward-only and reviewed; destructive changes are split across two releases (expand then contract).",
    ])),
    section("Indexing plan", table(["Table", "Index", "Reason"], indexPlan(category))),
  ]);
}

function entitySection(entity: EntityDef): string {
  return section(
    entity.name,
    joinSections([
      escapeMd(entity.purpose),
      table(["Field", "Type", "Notes"], entity.fields.map((f) => [f.name, f.type, [f.note, f.indexed ? "indexed" : "", f.sensitive ? "sensitive" : ""].filter(Boolean).join("; ")])),
      entity.relations.length
        ? `**Relations:** ${entity.relations.map((r) => `${r.type} → ${r.to}${r.via ? ` via ${r.via}` : ""}${r.note ? ` (${r.note})` : ""}`).join("; ")}`
        : `**Relations:** none`,
    ]),
    3,
  );
}

function erd(entities: EntityDef[]): string {
  const ids = new Set(entities.map((e) => e.id));
  const lines = ["erDiagram"];
  for (const entity of entities) {
    lines.push(`    ${entity.name} {`);
    for (const field of entity.fields.slice(0, 10)) {
      lines.push(`        ${mermaidType(field.type)} ${mermaidName(field.name)}`);
    }
    lines.push("    }");
  }
  for (const entity of entities) {
    for (const relation of entity.relations) {
      if (!ids.has(relation.to)) continue;
      const target = entities.find((e) => e.id === relation.to);
      if (!target) continue;
      const [left, right] = relation.type.split(":");
      lines.push(`    ${entity.name} ${mermaidCardinality(left)}--${mermaidCardinality(right)} ${target.name} : "${relation.type}"`);
    }
  }
  return mermaid(lines.join("\n"));
}

function mermaidType(type: string): string {
  return type.replace(/[^A-Za-z0-9_]/g, "_").slice(0, 20) || "string";
}
function mermaidName(name: string): string {
  return name.replace(/[^A-Za-z0-9_]/g, "_");
}
function mermaidCardinality(side: string | undefined): string {
  return side === "1" ? "||" : "o{";
}

function indexPlan(category: Category): string[][] {
  const rows: string[][] = [];
  for (const entity of category.entities) {
    for (const field of entity.fields) {
      if (!field.indexed) continue;
      rows.push([entity.name, field.name, field.note ?? "lookup by owner or status"]);
    }
  }
  return rows.slice(0, 24);
}

export function openApiDocument(ctx: CoreContext): Record<string, unknown> {
  const { intake, category } = ctx;
  const resources = category.entities.filter((e) => !["audit_logs", "notifications"].includes(e.id)).slice(0, 6);
  const paths: Record<string, unknown> = {};

  for (const resource of resources) {
    const base = `/${resource.id.replace(/_/g, "-")}`;
    const tag = resource.name;
    paths[base] = {
      get: {
        tags: [tag],
        summary: `List ${resource.name} records`,
        description: `Returns a cursor-paginated list scoped to the caller's tenant. Implementations must filter by the authenticated membership, not by a client-supplied tenant id.`,
        parameters: [
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 20 } },
          { name: "cursor", in: "query", schema: { type: "string" } },
          { name: "q", in: "query", schema: { type: "string", maxLength: 120 } },
        ],
        responses: {
          "200": {
            description: "Paginated collection",
            content: { "application/json": { schema: { $ref: "#/components/schemas/Paginated" } } },
          },
          "401": { $ref: "#/components/responses/Unauthorized" },
          "403": { $ref: "#/components/responses/Forbidden" },
          "429": { $ref: "#/components/responses/RateLimited" },
        },
      },
      post: {
        tags: [tag],
        summary: `Create a ${resource.name}`,
        parameters: [{ name: "Idempotency-Key", in: "header", required: true, schema: { type: "string", minLength: 16, maxLength: 120 } }],
        requestBody: { required: true, content: { "application/json": { schema: { $ref: `#/components/schemas/${resource.name}Input` } } } },
        responses: {
          "201": { description: "Created", content: { "application/json": { schema: { $ref: `#/components/schemas/${resource.name}` } } } },
          "400": { $ref: "#/components/responses/BadRequest" },
          "409": { description: "Idempotency key replay or conflicting state" },
        },
      },
    };
    paths[`${base}/{id}`] = {
      get: {
        tags: [tag],
        summary: `Get a ${resource.name} by id`,
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } }],
        responses: {
          "200": { description: "Record", content: { "application/json": { schema: { $ref: `#/components/schemas/${resource.name}` } } } },
          "404": { description: "Not found or not permitted (existence is not disclosed)" },
        },
      },
      patch: {
        tags: [tag],
        summary: `Update a ${resource.name}`,
        parameters: [
          { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } },
          { name: "If-Match", in: "header", required: true, schema: { type: "integer" }, description: "Optimistic concurrency version" },
        ],
        requestBody: { required: true, content: { "application/json": { schema: { $ref: `#/components/schemas/${resource.name}Input` } } } },
        responses: {
          "200": { description: "Updated" },
          "412": { description: "Version conflict — refetch and retry" },
        },
      },
    };
  }

  return {
    openapi: "3.1.0",
    info: {
      title: `${intake.productName} API`,
      version: "1.0.0",
      description: `Contract for the ${category.name} product. Generated by Blueprint AI. Implementations must enforce authentication, authorisation, validation, and rate limiting on the server for every operation.`,
    },
    servers: [{ url: "/api" }],
    tags: resources.map((r) => ({ name: r.name })),
    paths,
    components: {
      securitySchemes: {
        sessionCookie: { type: "apiKey", in: "cookie", name: "__Host-session" },
      },
      responses: {
        Unauthorized: { description: "Missing or invalid session" },
        Forbidden: { description: "Authenticated but not permitted" },
        BadRequest: { description: "Schema validation failed", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } },
        RateLimited: { description: "Too many requests", headers: { "Retry-After": { schema: { type: "integer" } } } },
      },
      schemas: {
        Error: {
          type: "object",
          required: ["error"],
          properties: {
            error: { type: "object", required: ["code", "message"], properties: { code: { type: "string" }, message: { type: "string" }, correlationId: { type: "string" } } },
          },
        },
        Paginated: {
          type: "object",
          required: ["data", "nextCursor"],
          properties: { data: { type: "array", items: { type: "object" } }, nextCursor: { type: ["string", "null"] } },
        },
        ...Object.fromEntries(
          resources.flatMap((resource) => {
            const required = resource.fields.filter((f) => f.name === "id").map((f) => f.name);
            return [
              [
                resource.name,
                {
                  type: "object",
                  required: required.length ? required : ["id"],
                  properties: Object.fromEntries(resource.fields.map((f) => [f.name, jsonTypeFor(f.type)])),
                },
              ],
              [resource.name + "Input", { type: "object", properties: Object.fromEntries(resource.fields.filter((f) => !["id", "createdAt", "updatedAt", "deletedAt"].includes(f.name)).map((f) => [f.name, jsonTypeFor(f.type)])) }],
            ];
          }),
        ),
      },
    },
  };
}

function jsonTypeFor(type: string): Record<string, unknown> {
  const base = type.replace(/ \| null$/, "");
  const nullable = type.includes("| null");
  let schema: Record<string, unknown>;
  if (base === "uuid") schema = { type: "string", format: "uuid" };
  else if (/^(smallint|integer|bigint|numeric)/.test(base)) schema = { type: base === "bigint" ? "integer" : "integer" };
  else if (base === "boolean") schema = { type: "boolean" };
  else if (base.startsWith("timestamptz") || base === "date") schema = { type: "string", format: base === "date" ? "date" : "date-time" };
  else if (base === "jsonb") schema = { type: "object" };
  else schema = { type: "string" };
  if (nullable) schema.nullable = true;
  return schema;
}

export function apiDocument(ctx: CoreContext): string {
  const { intake } = ctx;
  return joinSections([
    heading(`${intake.productName} — API Contract Guide`, 1),
    `The machine-readable contract is in \`api/openapi.json\` in the export. This guide covers the conventions the contract cannot express.`,
    section("Conventions", table(["Concern", "Convention"], [
      ["Base path", "/api, versioned by additive evolution only"],
      ["Auth", "Session cookie for browsers; short-lived bearer tokens for machine clients (separate audience)."],
      ["Errors", "RFC 9457-style problem object with code, message, and correlationId."],
      ["Pagination", "Cursor-based with nextCursor; never offset for feeds or large tables."],
      ["Idempotency", "Idempotency-Key header required on all POST writes."],
      ["Concurrency", "If-Match with the row version; 412 on conflict."],
      ["Rate limits", "Per identity and route class; 429 with Retry-After."],
      ["Dates", "ISO 8601 UTC with Z suffix; local rendering is a client concern."],
      ["Filtering", "Allow-listed fields only; unknown query parameters are rejected."],
    ])),
    section("Status codes", bullets([
      "401 unauthenticated, 403 authenticated but not permitted, 404 for missing or hidden resources (never leak existence across tenants).",
      "409 for state conflicts, 412 for version conflicts, 422 for semantic validation failures.",
      "5xx always includes a correlation id; the response never includes stack traces.",
    ])),
    section("Versioning policy", bullets([
      "Additive fields are non-breaking; removing or renaming requires a new path version.",
      "Deprecations are announced in headers (`Deprecation`, `Sunset`) for at least one release cycle.",
      "Breaking changes require a migration guide and a rollback plan.",
    ])),
    section("Example request", code("bash", `curl -X POST https://app.example.com/api/orders \\
  -H "Content-Type: application/json" \\
  -H "Idempotency-Key: $(uuidgen)" \\
  -b "__Host-session=…" \\
  -d '{"example":"see openapi.json"}'`)),
  ]);
}

export function authenticationDesign(ctx: CoreContext): string {
  const { intake } = ctx;
  const flow = mermaid([
    "sequenceDiagram",
    "    autonumber",
    "    participant U as User",
    "    participant A as App",
    "    participant I as Identity",
    "    participant S as Session store",
    "    U->>A: Submit credentials or initiate OAuth",
    "    A->>I: Verify (hash compare or code exchange)",
    "    I-->>A: Verified identity",
    "    A->>S: Create session (rotation + expiry)",
    "    A-->>U: Set HttpOnly secure cookie",
    "    U->>A: Request with cookie",
    "    A->>S: Validate session and membership",
    "    S-->>A: Active session",
    "    A-->>U: Authorised response",
  ]);
  const methods = intake.authMethods;
  return joinSections([
    heading(`${intake.productName} — Authentication and Session Design`, 1),
    section("Sign-in flow", flow),
    section("Selected methods", table(["Method", "Implementation notes", "Risk"], methods.map((m) => [m, methodNote(m).impl, methodNote(m).risk])),
    ),
    section("Session rules", table(["Rule", "Value", "Rationale"], [
      ["Cookie name", "__Host-session", "The __Host- prefix forbids subdomain and path overrides."],
      ["Flags", "HttpOnly; Secure; SameSite=Lax", "Blocks script access and cross-site POSTs; Lax keeps normal navigation working."],
      ["Idle expiry", "30 minutes of inactivity for privileged roles, 7 days standard", "Bounds the window a stolen cookie is useful."],
      ["Absolute expiry", "12 hours", "Forces re-authentication daily."],
      ["Rotation", "On sign-in and on privilege elevation", "Defeats session fixation."],
      ["Revocation", "Server-side session table with instant revoke", "Enables sign-out-everywhere and incident response."],
      ["Concurrent sessions", "5, oldest evicted", "Limits token sprawl without annoying normal users."],
    ])),
    section("Account recovery", bullets([
      "Recovery tokens are 256-bit random, stored as SHA-256 hashes, single-use, and expire in 30 minutes.",
      "The response is identical whether or not the account exists (no enumeration).",
      "Completing recovery revokes all existing sessions and notifies the account owner.",
      "Rate limit recovery requests per account and per IP; alert on bursts.",
    ])),
    section("Multi-factor authentication", bullets([
      "TOTP or passkeys; SMS only as a last resort due to SIM-swap risk.",
      "Ten single-use recovery codes generated at enrolment and stored hashed.",
      "Privileged roles cannot be assigned without MFA enrolled.",
      "MFA changes trigger an email notification and a 24-hour step-up requirement for sensitive actions.",
    ])),
    callout("important", "Never roll your own password hashing or token format. Use a maintained library and the platform's crypto primitives."),
  ]);
}

function methodNote(method: Intake["authMethods"][number]): { impl: string; risk: string } {
  return {
    "email-password": { impl: "Argon2id with per-user salt, breached-password screening, uniform failure messaging.", risk: "Credential reuse; mitigate with breach checks and MFA." },
    "social-oauth": { impl: "Authorization Code with PKCE; verify state and nonce; map to a local account.", risk: "Provider outage and account-linking confusion." },
    "magic-link": { impl: "Single-use, 15-minute tokens; invalidate on use; do not reveal existence.", risk: "Email interception; bind the link to the requesting device where possible." },
    passkeys: { impl: "WebAuthn with resident credentials; store public keys only; support device sync.", risk: "Recovery UX; provide a fallback path that is still strong." },
    "sso-saml": { impl: "SAML 2.0 or OIDC with signed assertions, audience restriction, and clock-skew handling.", risk: "Misconfiguration; support cert rotation and test the failure path." },
    "phone-otp": { impl: "6-digit codes with 5-minute expiry, per-number rate limits, and toll-fraud protection.", risk: "SIM swap and SMS pumping; use a provider with fraud controls." },
    none: { impl: "Read-only public surfaces only; no session is issued.", risk: "Any future write requires introducing authentication first." },
  }[method];
}

export function threatModel(ctx: CoreContext): string {
  const { category, intake, risk } = ctx;
  return joinSections([
    heading(`${intake.productName} — Threat Model (STRIDE)`, 1),
    `Risk tier **${risk.tier}** (score ${risk.score}). Trust boundaries: browser → edge, edge → application, application → database, application → third parties, and staff → production.`,
    section("Data-flow overview", mermaid([
      "flowchart TD",
      "    U[Untrusted user] -->|TLS| E[Edge]",
      "    E --> A[App]",
      "    A --> D[(Data store)]",
      "    A --> T[Third-party APIs]",
      "    St[Staff] --> A",
      "    St --> Prod[Production access]",
    ])),
    section(
      "Threat register",
      table(
        ["ID", "STRIDE", "Asset", "Threat", "Control", "ASVS", "Severity"],
        category.threats.map((t) => [t.id, t.stride, t.asset, t.threat, t.control, t.asvs, t.severity]),
      ),
    ),
    section("Out-of-scope threats", bullets([
      "Nation-state adversaries with supply-chain access to the cloud provider.",
      "Physical access to unlocked user devices.",
      "Denial of service large enough to saturate upstream network providers (mitigation is contractual).",
    ])),
    section("Review cadence", bullets([
      "Threat model reviewed whenever architecture, data classification, or third parties change.",
      "Reviewed at least every 6 months for critical-risk products, annually otherwise.",
      "Findings tracked as issues with owners; accepted risks documented with an expiry date.",
    ])),
    callout("note", ASVS_NOTE),
  ]);
}

export function privacyAssessment(ctx: CoreContext): string {
  const { intake, category } = ctx;
  const regimes = intake.compliance.filter((c) => c !== "none");
  return joinSections([
    heading(`${intake.productName} — Privacy and Compliance Assessment`, 1),
    callout("warning", "This assessment identifies obligations to investigate. It is not legal advice and does not certify compliance."),
    section("Data inventory", table(["Data", "Classification", "Purpose", "Retention"], personalDataInventory(category.id))),
    section("Lawful basis and consent", bullets([
      "Each processing purpose needs a documented lawful basis; consent is one basis, not the default.",
      "Consent records store the policy version, timestamp, method, and evidence.",
      "Withdrawal is as easy as giving consent and takes effect immediately for future processing.",
      "Marketing consent is separate from contractual and security messaging.",
    ])),
    section("Selected regimes", regimes.length ? table(["Regime", "Key duties for this product"], regimes.map((r) => [r.toUpperCase(), regimeNotes(r)])) : "No regulatory regime was selected. If you serve EU/UK, India, healthcare, or card payments, select the relevant regimes and regenerate."),
    section("Data subject rights", table(["Right", "Implementation", "Deadline"], [
      ["Access / portability", "Self-service export with a documented schema", "30 days (GDPR), per DPDP rules"],
      ["Erasure", "Request workflow with retention exceptions and completion evidence", "30 days, backups within the backup window"],
      ["Rectification", "Profile editing plus a support path for verified corrections", "30 days"],
      ["Objection / restriction", "Flag on the account that suspends non-essential processing", "30 days"],
    ])),
    section("Processors and transfers", bullets([
      "Maintain a sub-processor register with purpose, location, and DPA status.",
      "Cross-border transfers need a documented mechanism (SCCs, adequacy, or DPDP equivalent).",
      "New third-party SDKs require a privacy review before shipping.",
      "Customer-facing privacy notice lists every processor category actually used.",
    ])),
    section("Security linking", bullets([
      "Privacy controls are enforced by the security controls in the security document; do not duplicate them.",
      "A data protection impact assessment is required when processing is large-scale, systematic, or involves special-category data.",
    ])),
  ]);
}

function personalDataInventory(categoryId: string): string[][] {
  const common = [
    ["Account identity", "Personal", "Authentication and account management", "Life of account + 30 days"],
    ["Authentication logs", "Personal (pseudonymous)", "Security monitoring and incident response", "12 months"],
    ["Audit records", "Personal (pseudonymous)", "Accountability and dispute resolution", "7 years where required"],
  ];
  const extra: Record<string, string[][]> = {
    healthcare: [["Clinical records", "Special category / regulated", "Care delivery", "Statutory minimum, typically 7-10 years"], ["Consent records", "Sensitive", "Demonstrating lawful basis", "Life of record + 6 years"]],
    fintech: [["Transaction records", "Financial / regulated", "Service delivery and AML", "5-7 years"], ["Identity verification documents", "Sensitive", "KYC obligations", "5 years after relationship ends"]],
    ecommerce: [["Order and address data", "Personal", "Fulfilment and tax", "7 years for tax, minimised after 24 months"], ["Payment tokens", "Sensitive (no PAN stored)", "Recurring billing", "Life of relationship"]],
    marketplace: [["Seller identity and payout data", "Sensitive", "KYC and payouts", "5-7 years"], ["Dispute evidence", "Personal", "Dispute resolution", "2 years after closure"]],
    social: [["User-generated content", "Personal / potentially special category", "Publishing and community", "Until deletion + cache purge window"], ["Moderation records", "Personal", "Safety enforcement and appeals", "2 years"]],
    "ai-app": [["Prompts and completions", "Personal (may include sensitive)", "Service delivery", "Configurable, default 30 days"], ["Documents and embeddings", "Sensitive", "Retrieval", "Workspace policy, default 90 days"]],
    lms: [["Learner progress and assessment records", "Personal; possibly children's data", "Education delivery and certification", "Accreditation period + 3 years"]],
  };
  return [...(extra[categoryId] ?? []), ...common];
}

function regimeNotes(regime: string): string {
  const map: Record<string, string> = {
    gdpr: "Lawful basis, DPIA for high-risk processing, 72-hour breach notification, DPA with processors, EU representative if required.",
    dpdp: "Notice and consent in clear language, grievance officer, data principal rights, breach notification to the Data Protection Board.",
    hipaa: "Business associate agreements, minimum necessary access, security risk analysis, 60-day breach notification.",
    "pci-dss": "Card data out of scope via hosted fields, quarterly scanning, SAQ maintenance, key management evidence.",
    soc2: "Change management, access reviews, monitoring evidence, and incident response records across the trust criteria.",
    "wcag-aa": "WCAG 2.2 AA conformance with a published accessibility statement and a feedback channel.",
    none: "No regime selected.",
  };
  return map[regime] ?? "Confirm obligations with counsel.";
}

export function testingStrategy(ctx: CoreContext): string {
  const { intake, category, requirements, risk } = ctx;
  return joinSections([
    heading(`${intake.productName} — Testing Strategy`, 1),
    section("Test pyramid", table(["Layer", "Scope", "Target count", "Tool"], [
      ["Unit", "Pure functions, generators, validators, money math", "150+", "Vitest"],
      ["Integration", "Route handlers with a real database in a container", "40+", "Vitest + Testcontainers"],
      ["Contract", "OpenAPI schema conformance and response shapes", "All endpoints", "Schema assertions"],
      ["End-to-end", "Critical journeys across the real UI", `${Math.min(12, category.journeys.length + 4)}`, "Playwright"],
      ["Accessibility", "Key routes and interactive components", "All primary routes", "axe-core"],
      ["Performance", "Primary journey budget", "1 per release", "Lighthouse CI / k6"],
      ["Security", "Injection, IDOR, authz, CSRF, headers", "Per control", "Automated suite + ZAP baseline"],
    ])),
    section("Critical journeys to automate first", bullets(category.journeys.map((j) => `${j.name}: ${j.goal}`))),
    section("Security test cases", table(["Case", "Expected result"], [
      ["Cross-tenant record read with a valid session", "404, no data, audit entry"],
      ["Role escalation attempt via request body", "403, permission unchanged, alert"],
      ["Unparameterised input containing SQL metacharacters", "400 validation error, no query executed"],
      ["Stored XSS payload in a free-text field", "Rendered inert, no script execution"],
      ["CSRF POST from a foreign origin", "Rejected by SameSite plus origin check"],
      ["Replayed webhook with a valid signature", "De-duplicated, no double state change"],
      ["Oversized payload", "413 with a documented limit"],
      ["Rate-limit bypass attempt with spoofed headers", "Limit still enforced (IP resolved from the trusted source)"],
    ])),
    section("Release gates", checklist([
      { text: "All unit and integration tests pass on the release commit.", meta: "CI required check" },
      { text: "No P0 security control unverified.", meta: `ASVS ${risk.asvsLevel}` },
      { text: "Coverage on the domain layer >= 80%.", meta: "generators and money logic" },
      { text: "Accessibility scan clean on primary routes.", meta: "axe-core" },
      { text: "Performance budget met.", meta: "Lighthouse CI" },
      { text: "Rollback rehearsed in staging.", meta: "deployment" },
      { text: "Dependency and container scans show no high/critical findings.", meta: "SCA + image scan" },
    ])),
    section("Traceability", `Every must-priority requirement (${requirements.filter((r) => r.priority === "must").length}) maps to at least one test in the traceability matrix. Requirements without a test are not "done".`),
    section("Test data", bullets([
      "Factories generate realistic but synthetic data; production data is never copied to non-production.",
      "Personal data in fixtures uses reserved example domains and documented fake values.",
      "Database state is isolated per test with transactions or template databases.",
    ])),
  ]);
}

export function deploymentPlan(ctx: CoreContext): string {
  const { intake } = ctx;
  return joinSections([
    heading(`${intake.productName} — Deployment and Operations`, 1),
    section("Environments", table(["Environment", "Purpose", "Data", "Access"], [
      ["Local", "Development", "Seeded synthetic", "Developer"],
      ["Preview", "Per pull request", "Synthetic", "Team + reviewers"],
      ["Staging", "Release rehearsal", "Synthetic, production-shaped", "Team, VPN"],
      ["Production", "Live", "Real", "Break-glass only, audited"],
    ])),
    section("CI/CD pipeline", mermaid([
      "flowchart LR",
      "    PR[Pull request] --> Lint[Typecheck + lint]",
      "    Lint --> Unit[Unit tests]",
      "    Unit --> Build[Build]",
      "    Build --> Sec[SAST + SCA + secret scan]",
      "    Sec --> E2E[E2E on preview]",
      "    E2E --> Img[Image build + sign]",
      "    Img --> Stage[Deploy staging]",
      "    Stage --> Mig[Migrations + smoke]",
      "    Mig --> Approve[Manual approval]",
      "    Approve --> Prod[Deploy production]",
      "    Prod --> Watch[Metrics + error watch]",
    ])),
    section("Deployment strategy", bullets([
      "Rolling deploy with health checks and automatic rollback on failed readiness.",
      "Database migrations are expand → deploy → contract, never destructive in a single step.",
      "Feature flags gate risk; flags are removed within one sprint of full rollout.",
      "Backward-compatible API changes only; clients update before removals.",
      "Blue/green or canary for high-risk releases with automated metric comparison.",
    ])),
    section("Rollback", table(["Layer", "Mechanism", "Time to recover"], [
      ["Application", "Redeploy the previous image", "< 5 minutes"],
      ["Database", "Forward-fix preferred; PITR restore for corruption", "< 60 minutes"],
      ["Configuration", "Versioned config with instant revert", "< 2 minutes"],
      ["Feature", "Disable the flag", "< 1 minute"],
    ])),
    section("Production readiness checklist", checklist([
      { text: "Health and readiness endpoints return correct status.", meta: "liveness/readiness" },
      { text: "Structured logs, metrics, and traces flowing with correlation ids.", meta: "observability" },
      { text: "Backups enabled, encrypted, and a restore has been tested.", meta: "RTO/RPO" },
      { text: "Alerts wired to an on-call destination with a runbook link.", meta: "paging" },
      { text: "Security headers verified on the deployed host.", meta: "headers" },
      { text: "Secrets loaded from the secret manager, never baked into images.", meta: "secrets" },
      { text: "Cost budgets and alerts configured.", meta: "FinOps" },
      { text: "Incident response contacts and escalation path published.", meta: "IR" },
    ])),
  ]);
}

export function observabilityPlan(ctx: CoreContext): string {
  const { intake } = ctx;
  return joinSections([
    heading(`${intake.productName} — Observability and Maintenance`, 1),
    section("Signals", table(["Signal", "What to capture", "Alert threshold"], [
      ["Metrics", "Request rate, error rate, duration (RED) per route; saturation per dependency", "5xx > 1% over 5 min; p95 latency > 2x baseline"],
      ["Logs", "JSON with requestId, userId hash, route, status, duration; no PII", "Error burst > 20/min"],
      ["Traces", "End-to-end spans across app, database, and third parties", "Any span > 2 s on a critical path"],
      ["Audit events", "Auth, authorisation denials, exports, role changes", "Auth failures > 50/min from one IP"],
      ["Business metrics", "Signups, conversion, failure by step", "Drop > 30% versus same weekday"],
    ])),
    section("Dashboards", bullets([
      "Service health: RED metrics, dependency status, deploy markers.",
      "Security: failed sign-ins, authorisation denials, rate-limit triggers, admin actions.",
      "Business: the category metrics defined in the brief.",
      "Cost: spend by service and the top three drivers.",
    ])),
    section("Maintenance cadence", table(["Task", "Frequency", "Owner"], [
      ["Dependency updates and security patches", "Weekly triage, critical within 48 hours", "Engineering"],
      ["Access review", "Quarterly", "Admin"],
      ["Restore test", "Quarterly", "Operations"],
      ["Threat model review", "On architecture change, otherwise 6-monthly", "Security"],
      ["Retention job verification", "Monthly", "Engineering"],
      ["Runbook update", "After every incident", "On-call"],
    ])),
    section("Incident response", bullets([
      "Severity model with response times: SEV1 (data breach or outage) page immediately; SEV3 next business day.",
      "On-call rotation with a documented escalation path and a single incident commander.",
      "Blameless post-incident review within 5 business days, with actions and owners.",
      "Breach notification timelines documented per regime and rehearsed in a tabletop exercise.",
    ])),
  ]);
}

export function maintenanceGuide(ctx: CoreContext): string {
  const { intake, category } = ctx;
  return joinSections([
    heading(`${intake.productName} — Maintenance and Handover Guide`, 1),
    section("Repository conventions", bullets([
      "Trunk-based development with short-lived branches and required reviews.",
      "Conventional commits; changelog generated from history.",
      "Every directory has a README explaining its owner and purpose.",
      "Architecture decisions recorded as ADRs under `docs/adr/`.",
    ])),
    section("Local development", code("bash", `cp .env.example .env.local
npm ci
npm run dev        # http://localhost:3000
npm run typecheck
npm run test
npm run verify     # typecheck + unit + build`)),
    section("Backlog seeds", bullets([
      `Harden the ${category.roles.filter((r) => r.staff).length} staff-facing surfaces with MFA before external launch.`,
      "Add contract tests for third-party integrations with recorded fixtures.",
      "Add synthetic monitoring for the primary journey.",
      "Document the data retention schedule and wire the purge jobs.",
      ...category.edgeCases.slice(0, 3).map((e) => `Cover edge case: ${e}`),
    ])),
    section("Known limitations of this package", bullets([
      "Documents describe intent; they are not evidence of implementation.",
      "Effort estimates are ranges for planning, not commitments.",
      "Compliance sections identify duties to investigate with counsel.",
      `The category model is a starting point for ${intake.productName}; product discovery should refine it.`,
    ])),
  ]);
}

export function estimates(ctx: CoreContext): string {
  const { blueprint, intake } = ctx;
  return joinSections([
    heading(`${intake.productName} — Delivery Roadmap and Estimates`, 1),
    `Complexity is **${blueprint.summary.complexity}**, estimated at **${blueprint.summary.estimatedWeeks.min}-${blueprint.summary.estimatedWeeks.max} weeks** for one experienced full-stack engineer with design support. Multiply by roughly 0.65 for a well-coordinated team of three, and treat the range as planning input rather than a promise.`,
    section("Phases", table(["Phase", "Deliverable", "Exit criteria", "Weeks"], [
      ["0. Foundation", "Repo, CI, environments, auth skeleton, design tokens", "Deploys to staging with health checks and a passing pipeline", "1-2"],
      ["1. Core domain", `The primary ${ctx.category.name.toLowerCase()} workflow`, "Happy path works end to end with tests", "2-4"],
      ["2. Access and roles", "Permission matrix enforced, invitations, audit log", "Negative authorisation tests pass", "1-2"],
      ["3. Money and integrations", "Payments, webhooks, third-party adapters", "Idempotency and reconciliation proven", intake.payments === "none" ? "0" : "2-3"],
      ["4. Hardening", "Security controls, rate limits, headers, backups", "P0 controls verified with evidence", "1-2"],
      ["5. Quality", "Accessibility, performance, E2E coverage", "Release gates green", "1-2"],
      ["6. Launch", "Monitoring, runbooks, rollback rehearsal", "Production readiness checklist complete", "1"],
    ])),
    section("Sequencing rules", bullets([
      "Never start phase N+1 with an unverified P0 control from phase N.",
      "Ship phase 0 to staging on day one; a deployable skeleton early prevents integration surprises.",
      "Money paths are built before cosmetic features; they are the hardest to retrofit.",
      "Accessibility is built into components from phase 1, not audited at the end.",
    ])),
  ]);
}

export function riskRegister(ctx: CoreContext): string {
  const { blueprint, ctx: _ } = ctx as CoreContext & { ctx?: unknown };
  return joinSections([
    heading(`${ctx.intake.productName} — Risk Register`, 1),
    section("Scoring drivers", table(["Driver", "Points", "Reason"], ctx.risk.drivers.map((d) => [d.label, String(d.points), d.reason]))),
    `**Total: ${ctx.risk.score}/100 — ${ctx.risk.tier} risk. Target assurance: OWASP ASVS ${ctx.risk.asvsLevel}.**`,
    section("Risks and mitigations", table(["Risk", "Likelihood", "Impact", "Mitigation", "Owner"], [
      ["Requirements drift during build", "High", "Medium", "Traceability matrix; change control on must-priority requirements", "Product"],
      ["Cross-tenant data leak", ctx.intake.tenancy === "multi-tenant" ? "Medium" : "Low", "Critical", "Tenant-scoped data layer plus row-level security plus negative tests", "Engineering"],
      ["Payment or ledger inconsistency", ctx.intake.payments === "none" ? "Low" : "Medium", "High", "Idempotency keys, outbox, reconciliation job", "Engineering"],
      ["Scope creep in the first release", "High", "Medium", "Explicit out-of-scope list and a deferred backlog", "Product"],
      ["Single-person knowledge concentration", ctx.intake.teamShape === "solo" ? "High" : "Low", "High", "Documented runbooks and ADRs; pair on critical paths", "Leadership"],
      ["Third-party outage", "Medium", "High", "Timeouts, circuit breakers, graceful degradation", "Engineering"],
      ["Regulatory misclassification", ctx.intake.compliance.length === 0 ? "Medium" : "Low", "High", "Legal review before launch; documented obligations", "Compliance"],
    ])),
    section(
      "Assumptions register",
      orNone(blueprint.gaps.filter((g) => g.kind === "assumption").map((g) => `${g.summary} — ${g.recommendation}`)),
    ),
    section(
      "Open questions",
      orNone(blueprint.gaps.filter((g) => g.kind !== "assumption").map((g) => `${g.summary} — ${g.detail}`)),
    ),
  ]);
}


/** Render an explicit "none" line rather than leaving a heading with no body. */
function orNone(items: string[]): string {
  if (items.length === 0) return "_None identified for this configuration. Re-run the generator after any scope change._";
  return bullets(items);
}
