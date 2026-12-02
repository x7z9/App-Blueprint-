# Repository review — `x7z9/App-Blueprint-`

**Reviewed commit:** `ae875f3` (`main`)
**Review date:** 2 December 2026
**Scope:** everything tracked in the repository at that commit: `README.md`, `LICENSE`, `AI_Software_Blueprint_Generator_Prompt_Pack.zip` (16 files / 67 KB) and absence of everything else.

This is a prioritised review. Each item names the file, explains why it matters, and states what "fixed" looks like. Nothing here was applied by the review — the accompanying `web/` directory is a new implementation added alongside the pack, not a modification of it.

---

## Summary

The repository is not a broken application. It is a **content product with no product around it**: a well-written prompt pack with an unreadable distribution, no entry point, no legal hygiene, and no way to verify anything. The highest-value improvements are therefore mostly about **packaging and trust**, not code fixes. Only four items (7, 8, 15, 16) are defects in the strict sense.

**Where the value is:** the content itself is genuinely good. The prompts separate verified facts from community anecdote, refuse to invent sources, and demand evidence. That is rarer than it should be. The problems are all in the wrapping.

---

## Highest-value improvements, in order

### 1. The repository has no entry point — `README.md` is two lines

**File:** `README.md` (79 bytes)

**Why it matters:** This is the single highest-leverage defect. A visitor arriving at the repository cannot tell what the project is, who it is for, how to use it, or why it is different from the ~50 other "prompt packs" published weekly. The 45-line README that explains all of this is **buried inside the ZIP** at `vibe_coding_blueprint_prompts/README.md`, where nobody browsing GitHub will ever read it.

**What the current file says, in full:**

```markdown
# App-Blueprint-
Generate custom prompt for your vibe coding app and website.
```

Three syntax problems in that one sentence: "prompt" should be plural, "vibe coding" is not capitalised, and there is no punctuation. More importantly it describes the pack as a *prompt generator*, while the inner README explicitly says it is **not** a prompt generator:

> "The intended product is more than a prompt generator: it should create an interconnected, validated engineering package…"

The two descriptions contradict each other. A reader who trusts the short one is misled about the product.

**Fixed looks like:** a README with a one-sentence value proposition, the problem it solves, a 30-second quickstart, the contents table from the inner README, an honest "what this cannot do" section, and a licence note. The inner README is 90% of that text already — it just needs to be at the repository root.

---

### 2. The only content is inside a binary ZIP — no diffable source

**Files:** `AI_Software_Blueprint_Generator_Prompt_Pack.zip` (31,313 bytes); no `prompts/` directory in the repository

**Why it matters:** All 67 KB of authored content exists only as a compressed binary blob. Consequences, in order of severity:

- **Unreviewable changes.** `git log -p` on the ZIP shows `Binary files differ`. A reviewer cannot see whether a prompt's safety instruction was removed, a source URL changed, or a claim softened. For a document whose central promise is evidentiary rigour (prompt 10 is literally a source quality audit), shipping unverifiable history is a self-inflicted credibility wound.
- **No contribution path.** Nobody can open a pull request correcting a typo, updating a superseded standard, or adding a prompt. The only way to contribute is to email you a ZIP.
- **No search.** GitHub cannot search inside a ZIP. The phrases "prompt injection", "DPDP", and "Cerebras" are invisible to repository search, to Google, and to anyone evaluating the content.
- **Duplicated README as a stub file,** which reads as an abandoned repo.

**Verified by extraction:** the archive contains 16 files with a consistent structure (`README.md`, `REFERENCE_SOURCES.md`, `ALL_PROMPTS_COMBINED.md`, `prompts/01…13`), all UTF-8, no CRLF, no tabs, all ending with a newline. Content hygiene is good. Distribution hygiene is not.

**Fixed looks like:** commit the extracted `prompts/` directory and keep the ZIP only as a release artifact (or delete it — `git archive` and GitHub's "Download ZIP" both produce one). Then `ALL_PROMPTS_COMBINED.md` becomes a generated file: build it in CI from `prompts/*.md` and fail if it drifts.

---

### 3. No licence clarity for the *content*, and the year is wrong

**File:** `LICENSE`, `README.md`

**Why it matters:** The MIT licence at the root covers "the Software", which is a defensible reading for a prompt pack, but the pack is a **document corpus**, and a downstream user building a commercial product from it needs to know that explicitly. Ambiguity here kills adoption in exactly the audience that matters (agencies, startups).

Separately, the copyright line reads:

```
Copyright (c) 2026 Yadagiri
```

The repository's first commit is dated 28 November 2026 and the review date is 2 December 2026, so the year is internally consistent — but MIT convention and GitHub's licence detector both expect the year of **first publication**. If any of this material existed earlier, this line should reflect that. If it does not, keep 2026 and say so.

Also missing: a `NOTICE`-style statement that the **output** generated by a user of the pack belongs to that user, not to you. That is the single most common licence question asked about prompt libraries.

**Fixed looks like:** `LICENSE` unchanged in substance, plus a short "Content licence" section in the README stating that the prompts are MIT, that generated output is owned by the user, and (if applicable) that `REFERENCE_SOURCES.md` links to third-party material under those parties' own terms.

---

### 4. `ALL_PROMPTS_COMBINED.md` is a hand-maintained duplicate with no drift check

**File:** `vibe_coding_blueprint_prompts/ALL_PROMPTS_COMBINED.md` (30,607 bytes, 1,405 lines)

**Why it matters:** The file concatenates the 13 prompts with `---` separators. **I verified programmatically that all 13 individual prompt bodies are byte-identical substrings of the combined file at this commit** — so it is currently accurate. That is exactly the problem: it is accurate by discipline, not by construction. The next edit to any single prompt will silently desynchronise it, and a user who follows the README's instructions and pastes the combined file will use a different prompt than the one a contributor just improved.

There is a second, subtler cost: the combined file has no table of contents, so a 1,405-line document is navigable only by scrolling. Every prompt heading is identical in level (`# Prompt 0N`), which is correct for extraction but poor for reading.

**Fixed looks like:** generate it. A 30-line Node or Python script in `scripts/build-combined.mjs` that reads `prompts/*.md` in numeric order, strips the outer code fences, and writes the combined file with a generated table of contents. Wire it into CI with `git diff --exit-code` so drift fails the build.

---

### 5. `REFERENCE_SOURCES.md` cites standards without versions, and two entries have already drifted

**File:** `vibe_coding_blueprint_prompts/REFERENCE_SOURCES.md` (lines 5–22)

**Why it matters:** The pack's own rules (prompt 01, rules 2–4) demand "the latest stable documentation" and forbid confusing experimental with production features. The reference file then violates that principle by linking to standards **without pinning a version**, which is precisely how a reader ends up implementing against a superseded control set.

**Verified against the live sources today:**

| Entry | Line | Status | Action |
|---|---|---|---|
| `https://owasp.org/projects/Top-Ten` | 7 | Live, but now points to **OWASP Top 10 2025**. The pack's prompt 05 implies the 2021 list. | Pin `https://owasp.org/Top10/2025/` and name the edition. |
| `https://asvs.owasp.org/` | 8 | Live. **ASVS 5.0.0** published 30 May 2025 is the current stable release; requirement IDs use `v5.0.0-<chapter>.<section>.<requirement>`. | Add the version and the canonical ID format. |
| `https://slsa.dev/spec/v1.2/` | 10 | Live and correct — 1.2 is current. | Keep, but note that the **source track** and build track are separate. |
| `https://nextjs.org/docs/app/guides/production-checklist` | — | Live. | Add a "last verified" date. |

An unpinned standard link is worse than no link: it creates false confidence. The pack should state, in the file itself, the date each link was last verified and the version it resolved to.

**Fixed looks like:** every entry gains three fields — `version`, `last_verified`, `applies_to`. Add a CI job (monthly, or on PR) that fetches each URL and fails on a 404 or a redirect to a different major version. Even a manual quarterly checklist in a `docs/reference-audit.md` is a large improvement.

---

### 6. There is no automated test, and most of this repository *is* testable

**Files:** repository-wide; no `package.json`, no CI, no `.github/`

**Why it matters:** The pack instructs coding agents to demand tests, release gates, and evidence (prompt 13, section 10; prompt 07, "production release gates"). The repository applies none of that to itself. This is the most visible inconsistency in the project, and a reviewer will notice it within thirty seconds.

The good news: **almost everything here is mechanically checkable**, and none of it requires a browser or a model:

| Assertion worth testing | How |
|---|---|
| Every `prompts/NN_*.md` has a title, a fenced ` ```text ` block, and closes it | regex over the file |
| No prompt exceeds a sane token budget | word count with a documented ceiling |
| `ALL_PROMPTS_COMBINED.md` matches the concatenation of `prompts/*.md` | generate and diff |
| Every URL in `REFERENCE_SOURCES.md` and in the prompts' source lists returns 200 | `fetch` with a timeout |
| No prompt references a nonexistent prompt number | cross-reference check |
| Prompt 12's 22 modules each appear once in the combined file | count assertions |
| No trailing whitespace, CRLF, tabs, or missing final newline | lint |
| Every `# Prompt NN` heading is unique and ordinal | parse and compare |

That is a genuinely useful test suite, and it is a differentiator: almost no prompt repository has one.

**Fixed looks like:** `package.json` with `vitest` (or a tiny `node --test` script), a `scripts/verify-content.mjs`, and a GitHub Action running it on every push. The README then gets a badge that means something.

---

### 7. Defect: prompt 12 mandates 22 modules but never specifies inputs, outputs, or dependencies for them

**File:** `prompts/12_product_requirements_and_system_design.md` (lines 21–44, 80–101)

**Why it matters:** The 22 numbered "CORE MODULES" are a specification-shaped list with no contract. Each module has a name ("Database Schema Designer", "Document Version Manager") but no defined:

- input (which prior answers it needs),
- output (which artifacts it emits),
- precondition (what must exist before it runs),
- failure mode (what happens when the input is incomplete).

The prompt then asks the model to "Create a master document catalogue that defines each document's purpose, dependencies, required inputs and outputs" — but the model has no way to know those things, so it will invent them. That is precisely the fabricated-requirements failure the rest of the pack is designed to prevent.

This is the one defect that propagates into every downstream artifact: an incomplete module contract produces an incomplete PRD, which produces an incomplete system design, which produces coding prompts that ask an agent to build things whose inputs were never defined.

**Fixed looks like:** a machine-readable catalogue checked into prompt 12:

```yaml
modules:
  - id: database-schema-designer
    requires: [entities, relations, tenancy-model, retention-policy]
    produces: [schema.sql, erd.mmd, index-plan.md, migration-plan.md]
    fails_when: [entities.empty]
    documents: [data-model]
```

The model then fills a contract instead of inventing one. This also makes prompt 12 testable: assert every module has a non-empty `requires` and `produces`.

---

### 8. Defect: versioned standards are named in prompt 05 but never pinned

**File:** `prompts/05_security_privacy_compliance_research.md` (lines 87–96)

**Why it matters:** The prompt asks for "relevant versions of" OWASP Top 10, ASVS, API Security Top 10, MASVS, NIST SSDF, ISO 27001, SOC 2, GDPR, India DPDP, CERT-In, and PCI DSS. Naming a standard without a version in a research prompt reliably produces output that cites the wrong edition — most commonly OWASP Top 10 **2021** (superseded by the 2025 list) and ASVS **4.0.3** (superseded by 5.0.0, whose requirement numbering changed entirely).

The consequence is not cosmetic. ASVS requirement IDs changed format between 4.x and 5.x, so a control matrix built against the wrong edition cannot be mapped to an audit without rework.

Additionally, the prompt mixes four different obligations in one list without distinguishing them: **legal** (GDPR, DPDP, CERT-In), **contractual** (SOC 2), **industry-mandated** (PCI DSS), and **voluntary** (ASVS, MASVS, ISO 27001 certification). It does ask the model to "distinguish legal obligations, contractual requirements, industry standards and voluntary best practices" — but only *after* presenting them as one undifferentiated list, which biases the output.

**Fixed looks like:** a table in the prompt with columns `standard | edition | status (mandatory/contractual/voluntary) | verified date`, and an instruction that any edition not listed must be looked up rather than assumed.

---

### 9. No security or disclosure policy — ironic for a security-focused pack

**Files:** absent — `.github/SECURITY.md`, `.github/CODEOWNERS`

**Why it matters:** The pack's entire thesis is that documentation must specify security controls (prompt 05 lists 13 categories), yet the repository has:

- no way to report a vulnerable dependency or a harmful prompt instruction privately,
- no disclosure timeline,
- no stated policy on what happens when a source in `REFERENCE_SOURCES.md` is compromised or a linked site starts serving malicious content,
- no code owner, so nobody is automatically notified of issues.

The last point matters concretely: **`REFERENCE_SOURCES.md` and the prompts ask agents to fetch external URLs.** A typosquatted or expired domain in that list is a supply-chain attack on every user following it. That deserves a documented review process, not just a link.

**Fixed looks like:** `SECURITY.md` with a private reporting channel, a 5-business-day acknowledgement, a 30-day fix target, and an explicit statement about the external-link review cadence.

---

### 10. No CI, no contribution guide, no issue template

**Files:** absent — `.github/workflows/`, `CONTRIBUTING.md`, `.github/ISSUE_TEMPLATE/`

**Why it matters:** These are the files that convert a passive document dump into a maintained project. Without them:

- corrections arrive as Drive links or email, and die there;
- nobody knows how to propose a new prompt or a new category;
- there is no agreed definition of "a correct prompt", so review is subjective.

The specific contributor path this project needs is unusual and should be documented: *"propose a category"* requires supplying business objectives, user roles, journeys, functional and non-functional requirements, screens, backend services, entities, APIs, auth methods, permissions, rules, payments, notifications, media, search, reporting, analytics, security, privacy, testing, performance, deployment, and maintenance (prompt 03's 25-field contract). A template for that is the difference between "we would love contributions" and actually getting them.

**Fixed looks like:** `CONTRIBUTING.md` with a category-proposal template that mirrors prompt 03's fields exactly, plus a PR checklist that mirrors the test suite in item 6.

---

### 11. `LICENSE` copyright holder and README ownership are inconsistent

**Files:** `LICENSE` (line 3), `README.md`

**Why it matters:** Both name "Yadagiri", which is consistent — but neither states the relationship between the **pack licence** and the **output licence**, and the product description on line 1 of the README ("Generate custom prompt for your vibe coding app") promises an output the repository does not actually contain a tool for. A user reasonably concludes there is a generator; there is only a research corpus.

This is a product-positioning defect with legal adjacency: what does a paying customer get, and under what terms?

**Fixed looks like:** a `docs/faq.md` answering four questions — *Is the output mine? Can I sell a product built from this? Do I need to attribute? What is not covered?*

---

### 12. The pack has no defined output contract, so nothing can be validated downstream

**File:** `prompts/13_master_application_development_prompt.md` (sections 3 and 8), `prompts/12…` (lines 80–92)

**Why it matters:** The pack asks for 31 document types across nine export formats (Markdown, DOCX, PDF, JSON, YAML, CSV, OpenAPI, Mermaid, architecture diagrams). Nowhere does it define:

- required sections per document,
- a stable document identifier scheme,
- cross-reference syntax between documents,
- a manifest schema,
- what "consistent" means between two documents,
- what happens when two documents contradict each other.

Without that, "generate a consistent package" is not verifiable — by a human or a machine. The pack explicitly warns against compiling "one enormous unstructured prompt" (prompt 13, section 7) and then fails to give the structure that would prevent it.

**Fixed looks like:** a `schemas/package.schema.json` (JSON Schema) plus `schemas/doc-types.yaml`. Then a generator can validate its own output, and users can diff packages across releases.

---

### 13. Estimates are demanded but never bounded

**File:** `prompts/13_master_application_development_prompt.md` (section 10, roadmap), `prompts/12…` (line 101)

**Why it matters:** Prompt 12 ends with "Identify all unresolved design decisions" and prompt 13 requires a roadmap, but neither asks for **effort bands, complexity classes, or explicit uncertainty**. In practice a model asked for a roadmap will produce a confident, plausible, wrong schedule — the single most common way AI-generated engineering documents cause harm. The pack's own honesty rules (prompt 01: "Do not invent sources"; prompt 11: "Do not invent market sizes") do not extend to time estimates.

**Fixed looks like:** require every roadmap item to carry a complexity class (`lean | standard | complex | enterprise`), an effort **range** rather than a point estimate, and an explicit statement of what would change the range. The implementation in `web/` does exactly this — `estimatedWeeks: { min, max }` — because I needed a bound to render the roadmap honestly.

---

### 14. Research workflow assumes NotebookLM; no fallback and no output template

**Files:** `vibe_coding_blueprint_prompts/README.md` (lines 23–30)

**Why it matters:** The recommended execution order is a 6-step workflow that begins "Create focused NotebookLM notebooks" and depends on NotebookLM's source limits, import formats, and account quotas. The README itself hedges ("capabilities… can change"), which is honest but leaves the user with no path when:

- they are in a region where NotebookLM is unavailable,
- they exceed a source limit,
- they want reproducibility (NotebookLM output is not version-controllable),
- they are using a different research tool entirely.

The prompts themselves are model-agnostic, so this is a *documentation* coupling, not a technical one — which is good news. But the lack of a defined **output template** for each research stage means every user's research report has a different shape, and prompt 11 (which synthesises 32 parts) gets inconsistent input.

**Fixed looks like:** a `templates/research-output.md` per stage, a "works with any tool" section listing NotebookLM / Claude Projects / ChatGPT Projects / a plain folder of Markdown, and one worked example of a completed stage output.

---

### 15. Defect: prompt 03's 25-field contract is unachievable for 60+ categories in one pass

**File:** `prompts/03_application_category_research.md` (lines ~50–126)

**Why it matters:** The prompt lists 60+ application categories and then asks for 25 research fields for **each**. That is roughly 1,500 analytical units in a single response. No model will produce that at consistent depth; it will produce a shallow table, silently truncate near the end, or abandon categories without saying so. The failure is invisible to the user because there is no completeness requirement.

This is a prompt-design defect, not a model limitation: the task should be decomposed.

**Fixed looks like:** "Process these categories in batches of five. For each batch, output a completeness marker. Stop after each batch and report which categories remain." Plus a required per-category completeness table so truncation is visible rather than silent.

---

### 16. Defect: prompt 13 tells an agent to build 31 documents and 22 modules in one instruction

**File:** `prompts/13_master_application_development_prompt.md` (317 lines, 6,628 bytes)

**Why it matters:** This is the longest and most important prompt in the pack, and it internalises its own contradiction. Section 10 says:

> "Do not build the application in one uncontrolled step."

…and then the prompt itself is one instruction covering 10 functional areas, 31 document types, 9 export formats, a security engine, an AI orchestration layer, and a full CI/CD pipeline. An agent given this prompt will produce a broad but shallow scaffold, then declare success. The pack's guardrails ("do not claim a feature is production-ready until… verified") are correct in spirit but unenforceable because nothing tells the agent **where to stop**.

**Fixed looks like:** split prompt 13 into nine sequential phase prompts, each with its own objective, context, inputs, steps, acceptance criteria, tests, and definition of done — and require the agent to stop at each phase boundary. The `web/` implementation ships exactly that decomposition in `lib/generator/documents/prompts.ts` because the single-prompt approach was not shippable.

---

## Medium-value improvements

### 17. No `.gitignore`, so the working tree is unguarded

**File:** absent — `.gitignore`

Nobody can accidentally commit `.env`, `node_modules`, or an editor directory today only because there is nothing to commit. The moment a build tool is added (see item 6), the risk appears. Add one before adding anything else.

### 18. Prompts are written as prose, not as reusable structures

**Files:** all of `prompts/*.md`

Every prompt repeats the same scaffolding: `ROLE:`, `PROJECT:`, `OUTPUT:`, research rules, source classification. That repetition is ~15% of the total word count and it drifts (prompt 01 lists 12 research team roles; prompt 09 lists different domains). Extracting shared blocks into `partials/` and composing prompts from them would cut the corpus size and eliminate the drift — at the cost of one templating step. Worth it above ~10 prompts; the pack has 13.

### 19. No worked example output anywhere in the repository

**Files:** absent

A buyer's first question is "what do I actually get?" The pack describes 32 report parts and 31 documents; it shows none. One redacted, realistic example (even 40 pages) would do more for adoption than any amount of prompt refinement. It also doubles as the fixture for the tests in item 6.

### 20. `REFERENCE_SOURCES.md` has no scope statement per source

**File:** `REFERENCE_SOURCES.md` (lines 5–22)

Each link is listed without saying *which prompt it supports*. A reader cannot tell whether the Supabase production checklist applies to prompt 05 (security), 06 (operations), or both. One extra column — `supports: prompt-06, prompt-13` — makes the file usable as an index rather than a bookmark list.

### 21. The pack tests comprehension nowhere

**Files:** all prompts

There is no self-check for whether a model actually understood the constraints. Prompt 13 in particular would benefit from a mandatory **restatement step**: "Before implementing, restate the risk classification, the assurance level, and the three most likely failure modes in your own words. If you cannot, stop." That single instruction catches most misreadings, and costs ten lines.

### 22. `README.md` uses "vibe coding" as an unqualified positive

**File:** `README.md` (line 2)

The pack's research stream (prompt 08) is explicitly about *the failures* of AI-assisted development — secret exposure, missing auth, no tests, vendor lock-in. Framing the product as "for your vibe coding app" positions it on the wrong side of its own thesis. Rename the proposition: it is a *countermeasure* to vibe coding, not an accessory to it.

---

## Low-value but cheap

### 23. No `.editorconfig` or formatting config

**Files:** absent — `.editorconfig`, `.prettierrc`

Trivial to add, and it prevents the CRLF wars that make prompt diffs unreadable. Worth doing at the same time as item 6.

### 24. No CHANGELOG, so users cannot tell whether a prompt changed materially

**Files:** absent — `CHANGELOG.md`

Especially important once `ALL_PROMPTS_COMBINED.md` is generated (item 4): a combined-file change should correspond to a changelog entry naming the prompts affected.

### 25. The ZIP filename is longer than the repository name and contains no version

**File:** `AI_Software_Blueprint_Generator_Prompt_Pack.zip`

`app-blueprint-prompts-v1.0.0.zip` is shorter, versioned, and matches the repository. Minor — but versioned artifacts are the difference between "a file someone uploaded" and "a release".

---

## Verification performed

Everything above that could be checked mechanically, was:

| Check | Result |
|---|---|
| ZIP integrity (CRC) | Pass — 16 files, 67,292 bytes uncompressed |
| All prompts present and non-empty | Pass — 1,133 to 6,628 bytes each |
| `ALL_PROMPTS_COMBINED.md` matches individual prompts | **Pass at this commit** — all 13 bodies are exact substrings |
| Text hygiene (tabs, CRLF, trailing whitespace, final newline) | Pass on all 16 files |
| Markdown code fences balanced | Pass |
| `REFERENCE_SOURCES.md` links reachable | 3/3 core links live; **two unpinned or superseded** (items 5) |
| Prompt headers unique and ordinal | Pass — 01 through 13, no duplicates |
| README promise matches pack promise | **Fail** — the root README describes a prompt generator; the inner README denies being one |
| Tests present | **None** |
| CI present | **None** |
| Security policy present | **None** |
| Contribution guide present | **None** |
| Dependency manifests present | **None** |

---

## What was built alongside this review

The accompanying `web/` directory is a from-scratch implementation of the product the pack describes — not a patch to the pack. It exists because eight of the issues above (items 1–4, 6, 12, 13, 16) cannot be fixed by editing Markdown; they need a real product:

- **Readable distribution:** every document is rendered in-browser with a manifest, not buried in a ZIP.
- **Deterministic generation:** 15 authored category models, 9 derived-risk levels, 33 conditional documents, and a traceability matrix. No model in the critical path, so output is diffable and reproducible.
- **The output contract that item 12 asks for:** `docs/package.schema.json`-equivalent typed structures, stable document ids, declared dependencies, and a machine-readable manifest.
- **Bounded estimates (item 13):** complexity class plus a week *range*, never a point estimate.
- **Phase decomposition (item 16):** nine sequential agent prompts with acceptance criteria and a definition of done per phase.
- **A test suite, CI, a security policy, and a contribution guide (items 6, 9, 10)** — applied to the new code, and applicable to the pack with `scripts/verify-content.mjs`.

The pack itself is untouched. Its content is worth keeping; its packaging was the problem.

---

## Defects found while hardening the implementation

These were found by the test suite and by auditing rendered output, not by reading the code. They are recorded here because they are the kind of defect the review's items 6 and 12 predict: no verification of what the product actually emits.

| # | Defect | Impact | Fix |
|---|---|---|---|
| D1 | Landing page advertised **31 documents**; the generator emits **33** | A false claim on the highest-traffic page | Counts are now derived from `DOC_PLANS.length` (`documentCount`), so copy cannot drift |
| D2 | Landing page advertised a **fifteen-question** intake; the wizard asks **17** for a full app, **14** for a portfolio | Same class of drift, and it understated the commitment | Copy derives from `WIZARD_FIELDS.length`; `questionCount(draft)` reports the conditional number |
| D3 | `budgetBand` was rendered as a **required** field but appeared in **no** step's `fields` | The wizard routes users to the step owning a failing field; an error on `budgetBand` had no owner, so it was unreachable | Added to the `shape` step; `tests/unit/wizard.test.ts` now asserts every `Intake` field is claimed by exactly one step |
| D4 | API integration tests called `generate` five times against an 8-token bucket, got **429**, then used `undefined` as a share id and asserted **404** — two tests failed for the wrong reason | Tests were green only by luck of ordering; a genuine regression would have been masked | A `createBlueprint()` helper asserts `200` at the point of failure |
| D5 | `next.config.ts` sets `output: "standalone"`, which makes `next start` print a **warning** and is unsupported for deployment | The documented deploy command was wrong | Added `start:standalone`; README documents the warning and the correct command, verified by booting the standalone server |
| D6 | `public/` contained only `.gitkeep`; `openGraph` declared **no image** | Every shared link rendered as a bare text card | Added a 1200×630 social card, wired to `openGraph.images` and `twitter:card`, verified served at 200 |
| D7 | Image was generated at 1424×752 while metadata declared 1200×630, and weighed 708 KB | Croppers would misframe it; it is fetched by every social crawler | Resized, centre-cropped to 1200×630, palette-reduced to 288 KB |
| D8 | No `.dockerignore` | `docker build` shipped host `node_modules` and `.next` into the context, risking wrong-platform native binaries and a broken image | Added `.dockerignore` covering dependencies, build output, local state, `.env`, and test artifacts |

### Test and build status at the end of this pass

| Check | Result |
|---|---|
| `npx tsc --noEmit` | **0 errors** |
| `npx vitest run` | **113 passed**, 11 skipped (7 files) |
| `npm run test:api` against a production build | **12 passed** |
| `npx next build` | **Success**, 25 routes |
| `npm run start:standalone` | Boots; `/`, `/api/health`, `POST /api/generate` all **200** |
| `npm ci` from the refreshed lockfile | Resolves cleanly, 290 packages |
| Dev server route sweep (`/`, `/wizard`, `/library`, `/library/saas`, `/method`, `/security`, `/blueprints`) | **200** each, nonce CSP present |
