# Contributing

## Before you start

- **Bugs and security issues:** see [SECURITY.md](SECURITY.md) for anything security-sensitive. Do not open a public issue for a vulnerability.
- **Feature ideas:** open an issue describing the user problem, not the solution. This project rejects features that cannot be verified by a test.

## Ground rules

These are not style preferences; pull requests that break them are closed.

1. **Deny by default.** Every new route declares the permission it requires.
2. **Validate at the boundary.** A new field means a new line in `lib/domain/validation.ts`, not a cast.
3. **No fake behaviour.** Do not add a button, endpoint, or control that pretends to work. If a capability is unavailable, return a clear error (see the AI enrichment route).
4. **Tests accompany behaviour.** A bug fix needs a regression test. A template change needs an assertion in `tests/unit/templates.test.ts`.
5. **Do not weaken security to make a demo pass.** No `unsafe-inline`, no disabled checks, no `any` without a written reason.
6. **Honest copy.** If a guarantee has a boundary, state the boundary.

## Development

```bash
cd web
npm ci
npm run dev
```

Before opening a PR:

```bash
npm run verify   # typecheck + 113 unit tests + production build
```

## Adding a category

Categories are data, not code paths.

1. Create `lib/domain/categories/<name>.ts` implementing the `Category` interface from `lib/domain/types.ts`.
2. Supply, at minimum: 3+ roles with permissions, 2+ journeys with system responses, 3+ entities with field types and constraints, 4+ screens with routes, roles and states, 4+ business rules, 4+ threats with ASVS references and controls, 2+ metrics, and compliance notes.
3. Register it in `lib/domain/categories/index.ts`.
4. Run `npm run test`. The integrity suite in `tests/unit/generator.test.ts` asserts every requirement above and will tell you exactly what is missing.

Nothing else needs to change: the wizard, risk model, generator, and export all derive from the registry.

## Adding a document

1. Add a render function in `lib/generator/documents/`.
2. Add a `DocPlan` entry in `lib/generator/index.ts` with a stable id, audience, rationale, dependencies, and — if it should quote package statistics — render it in the post-pass by listing its id alongside `doc-31`/`doc-32`.
3. Add an intent test to `tests/unit/templates.test.ts` asserting the document's *meaning*, not merely its existence.

## Changing the risk model

`lib/domain/risk.ts` is a public contract: the UI explains every point. If you change a weight:

- update the table in `web/README.md` and the "risk model" section of `/method`,
- update `tests/unit/risk.test.ts`, which asserts monotonicity in sensitivity and scale,
- keep the sum of drivers exactly equal to the reported score (a test asserts this).

## Commit and PR conventions

- Conventional commits: `feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`.
- One logical change per PR.
- PR description states: what changed, what was tested, what was **not** tested, and any risk introduced.

## Code style

- TypeScript strict, `noUncheckedIndexedAccess` on.
- Prefer pure functions in `lib/domain`; keep I/O in `lib/server` and route handlers.
- Comments explain *why*, never *what*.
- User-facing strings are sentence case, direct, and free of jargon.
