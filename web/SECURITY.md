# Security policy

## Reporting a vulnerability

**Do not open a public issue.**

Email the maintainer with:

- a description of the issue and its impact,
- reproduction steps or a proof of concept,
- the affected route, file, or version,
- whether you intend to disclose publicly, and when.

**Commitments:**

| Stage | Target |
|---|---|
| Acknowledgement | 5 business days |
| Initial triage and severity | 10 business days |
| Fix or mitigation for critical/high | 30 days |
| Coordinated disclosure | 90 days, or earlier by agreement |

Credit is given in the release notes unless you ask otherwise.

## Scope

In scope:

- the application in `web/` (routes, middleware, generator, export, persistence),
- the content generator's output, where it could cause a user to build something harmful (for example, a security control that is stated but unenforceable),
- supply-chain risk in `web/package.json` and `web/package-lock.json`.

Out of scope:

- share links being "unlisted but readable by anyone who has the link" — this is documented, intended behaviour, not a vulnerability,
- missing rate limits on a deployment that has disabled them,
- findings that require a compromised host or database.

## Security design summary

Read `web/README.md` ("Security model") and the in-app `/security` page. In brief:

- **No user accounts.** Share ids are 164-bit capability tokens from `crypto.randomBytes`; there are no credentials to steal.
- **Per-request nonce CSP.** No `unsafe-inline` for scripts, `object-src 'none'`, `base-uri 'none'`.
- **Single validation boundary.** Closed schemas, normalised strings, capped lists, unknown keys dropped.
- **Parameterised SQL only.** Payloads are checksummed on read.
- **Prototype-safe serialisation.** Depth-limited, rejects functions, class instances, and `__proto__`.
- **Rate limits that fail closed.** Forwarded headers are untrusted unless `TRUST_PROXY=1`.
- **Origin checks on every mutation**, in addition to SameSite cookies.
- **No fabricated AI output.** Enrichment returns `503` when unconfigured and `501` when configured without an approved adapter.

## Threat model (STRIDE, abbreviated)

| Threat | Mitigation |
|---|---|
| Spoofing via share-id guessing | 164-bit CSPRNG ids; identical 404 for unknown and malformed ids |
| Tampering with a stored blueprint | Payload checksum verified on every read; mismatch returns 404 |
| Repudiation of generation | `generation_events` table records timestamp, document count, and risk tier |
| Information disclosure via XSS | React escaping, HTML disabled in markdown, allow-listed link protocols, strict CSP |
| Information disclosure via logs | Correlation ids and routes only; no payload or PII logged |
| Denial of service | Token buckets on read/write/generate/ai/download, bounded bucket memory, body size caps |
| Elevation via header spoofing | `X-Forwarded-For` ignored unless explicitly trusted |
| Supply chain | Lockfile committed, `npm audit` in CI, SBOM artifact per release |

## Dependency policy

- Dependencies are pinned exactly in `package.json` (no `^` or `~`).
- `npm audit --audit-level=high` runs in CI.
- An SBOM (`cyclonedx`) is produced per release.
- A high or critical advisory without a patch is documented in the release notes with a compensating control.

## Handling generated content safely

The package contains documents that instruct AI coding agents. Treat them as **untrusted input to an agent** unless you generated them yourself:

- review staged prompts before pasting them into an agent with repository write access,
- do not grant an agent credentials to production,
- verify each phase's acceptance criteria yourself — the document says so for a reason.

## Supported versions

The latest release on `main` receives security fixes. Older tags do not.
