# Blueprint AI

Generate a validated, cross-referenced engineering package for a web or mobile product: requirements, architecture, data model, API contract, threat model, security controls, test plan, delivery roadmap, and staged coding prompts.

**The distinguishing decision: there is no model in the critical path.** Documents are composed from an authored domain model, so output is deterministic, diffable in review, reproducible in CI, and free of invented requirements. AI enrichment is an optional, additive layer that is off by default.

---

## Quick start

```bash
cd web
npm ci
cp .env.example .env.local      # optional; sensible defaults apply
npm run dev                     # http://localhost:3000
```

Requirements: **Node.js 22.5+** (for the built-in `node:sqlite` driver), npm 10+.

```bash
npm run typecheck   # strict TypeScript, zero errors is the gate
npm run test        # 113 unit tests
npm run build       # production build
npm run verify      # typecheck + test + build
npm run test:e2e    # Playwright, desktop + mobile viewports
```

---

## What it actually generates

A 17-question intake produces up to **33 conditional documents**. Steps are conditional, so a portfolio site is asked 14 questions and skips payments and tenancy entirely. Each document has a stable id, an audience, a rationale, and declared dependencies on other documents.

| Group | Documents |
|---|---|
| Decision | README, executive summary, project brief, PRD, roadmap, risk register |
| Requirements | Functional, non-functional, personas, journeys, stories, business rules, permission matrix |
| Design | Sitemap, screen inventory, frontend architecture, backend architecture |
| Data & API | Data model with ERD, API contract guide, machine-readable OpenAPI 3.1 |
| Security | Auth design, security architecture, threat model, verification checklist, audit logging, privacy assessment, roles matrix |
| Delivery | Testing strategy, deployment, observability, maintenance, nine phased coding prompts, `AGENTS.md`, traceability matrix, manifest |

Documents that do not apply are **listed with a reason** rather than silently dropped. A package for a public portfolio site omits the mobile store plan; one with no payments omits the payment design.

### Export

`GET /api/blueprints/:shareId/export?format=zip|json|md`

The ZIP contains `README.md`, `manifest.json`, `docs/*.md`, `AGENTS.md`, `api/openapi.json`, `security/controls.csv`, `requirements/*.csv`, `risks/gaps.csv`, `data/blueprint.json`, and `prompts/`. Files are written with a dependency-free ZIP writer (STORE method, CRC-32 verified, path-traversal rejected — covered by tests).

---

## The risk model

Risk is a transparent planning heuristic that selects control depth. Every point is attributable and visible in the UI.

| Driver | Range | Effect |
|---|---|---|
| Category | 0–25 | Money, health, third-party funds carry inherent risk |
| Data sensitivity | 0–30 | Regulated data multiplies breach impact |
| Regulatory scope | 0–18 | Each regime adds evidence obligations |
| Money movement | 0–16 | Idempotency, reconciliation, PCI scope |
| Tenancy | 2–12 | Multi-tenancy makes isolation bugs catastrophic |
| Identity | 0–8 | SSO and federation widen the auth surface |
| Scale | 0–14 | Availability expectations rise |
| Surfaces | 0–5 | Two clients double the release matrix |

| Score | Tier | Target assurance | Controls |
|---|---|---|---|
| 0–29 | Low | OWASP ASVS L1 | 14 |
| 30–49 | Moderate | ASVS L2 | 20 |
| 50–69 | High | ASVS L3 | 26 |
| 70–100 | Critical | ASVS L3 + independent review | 26+ |

Compliance sections identify duties to investigate. They are **not legal advice** and do not certify anything.

---

## Architecture

```
app/                    Route handlers, pages, layouts (App Router)
  api/generate/         POST — validate intake, generate, persist
  api/blueprints/       GET — list, read, export, enrich
  blueprint/[shareId]/  Document viewer
components/             Design system + wizard + viewer
lib/domain/             Types, validation, risk, 15 category models
lib/generator/          Deterministic pipeline and 33 document templates
lib/export/             ZIP writer and package assembly
lib/security/           Text hardening, CSV injection guards
lib/server/             Env, SQLite store, rate limiting, HTTP helpers
middleware.ts           Per-request nonce-based CSP
tests/                  unit (104), api (opt-in), e2e (Playwright)
```

### Generation pipeline

```
intake → validate → risk score → requirements + NFRs + controls + gaps
       → plan (which docs exist, which are skipped and why)
       → summarise (counts, complexity, estimate range, coverage)
       → render 33 documents → freeze → persist
```

Summarise before render is load-bearing: the README and roadmap quote the summary. Rendering them first produced empty values — a real defect, now covered by `tests/unit/templates.test.ts`.

### Category library

15 authored models, not templates: SaaS, e-commerce, marketplace, CRM, ERP, project management, analytics dashboard, healthcare, LMS, booking, fintech, social, AI app, content platform, portfolio.

Each supplies roles with permissions, journeys with system responses, entities with constraints, screens with explicit states, business rules, threats with ASVS references, edge cases, metrics, and compliance notes. Adding a category is a data change, not a code change.

---

## Security model

This is a tool that writes security plans, so it is built to survive its own checklist.

| Control | Implementation |
|---|---|
| **CSP** | Per-request nonce from middleware. `script-src 'self' 'nonce-…' 'strict-dynamic'`, no `unsafe-inline` for scripts, `object-src 'none'`, `base-uri 'none'`. |
| **No accounts** | Nothing to phish. Share ids are 164-bit capability tokens from `crypto.randomBytes`. |
| **Input validation** | One closed schema at the boundary (`lib/domain/validation.ts`). Unknown keys dropped, strings normalised (NFC, control characters stripped), lists capped and de-duplicated. |
| **SQL** | Prepared statements with bound parameters only. Payloads checksummed on read. |
| **Serialisation** | Depth-limited, prototype-safe encoder rejects functions, class instances, non-finite numbers, and `__proto__` keys. |
| **Rate limiting** | Token buckets per route class. `X-Forwarded-For` ignored unless `TRUST_PROXY=1`, so limits cannot be bypassed by header spoofing. |
| **CSRF** | SameSite cookies plus explicit origin checks on every mutation. |
| **Errors** | Correlation id, never a stack trace or SQL fragment. |
| **XSS** | All rendered markdown goes through `react-markdown` with HTML disabled and link protocols allow-listed. User text is escaped before entering tables. |
| **CSV injection** | Cells beginning `=`, `+`, `-`, `@` are prefixed with `'`. |
| **Search** | Capability pages are `noindex, nofollow, nocache`. |

### Known boundaries

- Share links are **unlisted, not access-controlled**. Anyone with the link can read the blueprint. Treat them as secrets.
- Rate limiting is **in-process**. Behind multiple instances it must be backed by a shared store; the `consume(key, policy)` interface is designed for that swap.
- AI enrichment returns **503 when unconfigured** and **501 when configured but no provider adapter is approved**. It never fabricates output.
- Generated documents are **plans**, not evidence of a secure or compliant system.

---

## Two deployment shapes

The same codebase produces a full server and a static CDN bundle. The difference
is real, not cosmetic, so it is stated plainly here and in the UI.

| | Server (default) | Static (`NEXT_PUBLIC_DEPLOYMENT=static`) |
|---|---|---|
| Generation | Server route, then persisted | In the browser |
| Persistence | SQLite | None — `sessionStorage` for the open tab |
| Share links | 164-bit capability tokens | Not available |
| History (`/blueprints`) | Live list from the database | Explains why it cannot exist |
| Exports | Streamed by the API | Built client-side, same bytes |
| CSP | Per-request nonce | Static policy from `public/_headers` |
| Rate limiting, audit log, AI enrichment | Yes | No |

The generator is pure and deterministic, which is why the static edition is a
real product rather than a demo. `lib/security/sha256.ts` replaces `node:crypto`
so blueprint ids can be computed in a browser; it is tested against Node's
implementation for byte equality.

```bash
npm run build          # server
npm run build:static   # CDN bundle in out/
```

Some pages need a different Next route-segment config per shape. Next requires
`dynamic` to be a literal string, so each such page has committed
`.server.tsx` and `.static.tsx` variants and `scripts/prepare-static.mjs` stages
the right one before a build.

### GitHub Pages

`.github/workflows/pages.yml` builds and deploys the static edition. It asserts
the export is complete before publishing: no API routes, `_headers` present, and
every asset prefixed with the project base path (`/App-Blueprint-`). A failure
there blocks the deploy rather than publishing a half-working site.

## Configuration

| Variable | Default | Notes |
|---|---|---|
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` | Public origin for share links, sitemap, OpenAPI servers. Defaulted with a warning in production. |
| `BLUEPRINT_DB_PATH` | `./.data/blueprints.db` | Falls back to in-memory if unwritable; `/api/health` reports the mode. |
| `BLUEPRINT_AI_PROVIDER` | unset | `openai` \| `anthropic` \| `mock`. No adapter is wired by default. |
| `BLUEPRINT_AI_API_KEY` | unset | Server-only. Never exposed to the client. |
| `TRUST_PROXY` | `0` | Set to `1` **only** behind a proxy that overwrites `X-Forwarded-For`. |
| `BLUEPRINT_FRAME_ANCESTORS` | unset | Comma-separated extra origins permitted to frame the app. |

Production fails closed with an actionable `503 deployment_misconfigured` if required configuration is missing.

### Reverse proxy checklist

`middleware.ts` sets the nonce-based CSP, `X-Frame-Options`, and the
`frame-ancestors` policy per request. Two things belong at the proxy instead,
because they depend on TLS termination:

```
Strict-Transport-Security: max-age=63072000; includeSubDomains; preload
HTTP → HTTPS 301
```

Do **not** send HSTS from the app: on a plain-HTTP deployment it would lock
users out of the origin. Also overwrite `X-Forwarded-For` at the proxy and set
`TRUST_PROXY=1`, otherwise rate limits key on the proxy's address and every
client shares one bucket.

---

## Deployment

**Docker** (multi-stage, non-root, health-checked, standalone output):

```bash
docker build --build-arg NEXT_PUBLIC_APP_URL=https://blueprint.example.com -t blueprint-ai web
docker run -p 3000:3000 -v blueprint-data:/data blueprint-ai
```

**Any Node host:**

```bash
npm ci && npm run build && npm start
```

The build emits `output: "standalone"`, so `next start` prints a warning and is
intended only for local verification. For a real deployment use the standalone
server, which is what the image runs:

```bash
npm run start:standalone     # node .next/standalone/server.js
```

Copy `.next/static` into `.next/standalone/.next/static` if you deploy the
standalone folder by hand; the Dockerfile already does this.

---

## Testing

```
113 unit tests        validation, risk monotonicity, all 15 categories,
                      every document template, determinism, wizard field coverage, escaping,
                      prototype pollution, ZIP integrity, CSV injection,
                      rate-limit refill and eviction, share-id entropy
11 api tests (opt-in) real HTTP surface against a production build
 6 e2e specs          full wizard journey, draft restore, 404s,
                      security headers, theme persistence, skip link
```

Unit tests have caught three real defects during development: summary-dependent documents rendering empty, a manifest that listed zero files, and headings with no body.

Run the HTTP suite against a running build:

```bash
npm run build && npx next start --port 3311 &
npm run test:api
```

---

## Adding a category

1. Implement the `Category` contract in `lib/domain/categories/`.
2. Register it in `index.ts`.
3. Run `npm run test` — the integrity suite asserts roles, journeys, entities, screens, threats, metrics, unique ids, and ASVS references for every category automatically.

---

## Licence

MIT. Generated packages belong to the person who generated them.
