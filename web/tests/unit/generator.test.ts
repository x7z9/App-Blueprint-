import { describe, expect, it } from "vitest";
import { categories, getCategory } from "@/lib/domain/categories";
import { generateBlueprint } from "@/lib/generator";
import { buildPhases } from "@/lib/generator/documents/prompts";
import { toDraft } from "@/lib/domain/validation";
import type { Intake } from "@/lib/domain/types";

const NOW = "2026-01-15T09:00:00.000Z";

function intakeFor(categoryId: string, overrides: Partial<Intake> = {}): Intake {
  return toDraft({
    categoryId,
    productName: "Test Product",
    oneLiner: "A tool that helps a specific group of people complete a recurring job faster and with fewer errors.",
    platform: getCategory(categoryId)?.defaultPlatform ?? "web",
    dataSensitivity: categoryId === "healthcare" ? "regulated" : "personal",
    ...overrides,
  });
}

describe("category library integrity", () => {
  it("has fifteen categories with unique ids", () => {
    expect(categories.length).toBe(15);
    expect(new Set(categories.map((c) => c.id)).size).toBe(categories.length);
  });

  it.each(categories.map((c) => [c.id, c] as const))("%s has a complete authored model", (_id, category) => {
    expect(category.roles.length).toBeGreaterThanOrEqual(3);
    expect(category.journeys.length).toBeGreaterThanOrEqual(2);
    expect(category.entities.length).toBeGreaterThanOrEqual(3);
    expect(category.screens.length).toBeGreaterThanOrEqual(4);
    expect(category.businessRules.length).toBeGreaterThanOrEqual(4);
    expect(category.threats.length).toBeGreaterThanOrEqual(4);
    expect(category.metrics.length).toBeGreaterThanOrEqual(2);
    expect(category.complianceNotes.length).toBeGreaterThanOrEqual(1);

    // Unique local ids
    expect(new Set(category.roles.map((r) => r.id)).size).toBe(category.roles.length);
    expect(new Set(category.screens.map((s) => s.id)).size).toBe(category.screens.length);
    expect(new Set(category.entities.map((e) => e.id)).size).toBe(category.entities.length);

    // Every journey step names an actor and a system response.
    for (const journey of category.journeys) {
      for (const step of journey.steps) {
        expect(step.actor.length).toBeGreaterThan(1);
        expect(step.systemResponse.length).toBeGreaterThan(10);
      }
    }

    // Every screen declares at least one state and role.
    for (const screen of category.screens) {
      expect(screen.roles.length).toBeGreaterThan(0);
      expect(screen.states.length).toBeGreaterThan(0);
      expect(screen.route.startsWith("/")).toBe(true);
    }

    // Every threat has an ASVS reference and a control.
    for (const threat of category.threats) {
      expect(threat.asvs).toMatch(/^V\d+/);
      expect(threat.control.length).toBeGreaterThan(20);
    }
  });
});

describe("generateBlueprint", () => {
  it("generates for every category without throwing", () => {
    for (const category of categories) {
      const blueprint = generateBlueprint(intakeFor(category.id), { now: NOW });
      expect(blueprint.docs.length).toBeGreaterThan(20);
      expect(blueprint.summary.productName).toBe("Test Product");
    }
  });

  it("is deterministic for the same intake and timestamp", () => {
    const intake = intakeFor("saas");
    const a = JSON.stringify(generateBlueprint(intake, { now: NOW }));
    const b = JSON.stringify(generateBlueprint(intake, { now: NOW }));
    expect(a).toBe(b);
  });

  it("produces a stable blueprint id for identical intake", () => {
    const a = generateBlueprint(intakeFor("crm"), { now: NOW });
    const b = generateBlueprint(intakeFor("crm"), { now: "2027-01-01T00:00:00.000Z" });
    expect(a.id).toBe(b.id);
  });

  it("reports 100% traceability for a fully specified intake", () => {
    const blueprint = generateBlueprint(intakeFor("ecommerce", { payments: "one-time", compliance: ["gdpr"] }), { now: NOW });
    expect(blueprint.traceability.length).toBeGreaterThan(10);
    expect(blueprint.summary.coveragePercent).toBe(100);
    expect(blueprint.traceability.every((t) => t.tests.length > 0)).toBe(true);
  });

  it("keeps requirement ids unique", () => {
    const blueprint = generateBlueprint(intakeFor("marketplace", { payments: "marketplace-payouts", tenancy: "multi-tenant" }), { now: NOW });
    const ids = blueprint.requirements.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("only includes docs with non-empty markdown or structured data", () => {
    for (const category of categories) {
      const blueprint = generateBlueprint(intakeFor(category.id), { now: NOW });
      for (const doc of blueprint.docs) {
        const hasContent = doc.markdown.trim().length > 40 || doc.data !== undefined;
        expect(hasContent, `${category.id}/${doc.id} (${doc.title}) is empty`).toBe(true);
      }
    }
  });

  it("never leaks template artefacts into rendered markdown", () => {
    for (const category of categories) {
      const blueprint = generateBlueprint(intakeFor(category.id), { now: NOW });
      for (const doc of blueprint.docs) {
        expect(doc.markdown).not.toContain("undefined");
        expect(doc.markdown).not.toContain("[object Object]");
        expect(doc.markdown).not.toContain("NaN");
        expect(doc.markdown).not.toContain("${");
      }
    }
  });

  it("never emits an 'undefined' table cell for any category", () => {
    for (const category of categories) {
      const blueprint = generateBlueprint(intakeFor(category.id), { now: NOW });
      for (const doc of blueprint.docs) {
        for (const line of doc.markdown.split("\n")) {
          if (!line.trim().startsWith("|")) continue;
          // A literal `undefined` cell means a template interpolated a missing value.
          // `null` inside a type annotation (e.g. "timestamptz | null") is legitimate.
          expect(line, `${category.id}/${doc.id}`).not.toMatch(/\|\s*undefined\s*\|/);
          expect(line, `${category.id}/${doc.id}`).not.toMatch(/\|\s*NaN\s*\|/);
        }
      }
    }
  });

  it("records skipped documents and never includes them in docs", () => {
    const blueprint = generateBlueprint(intakeFor("portfolio", { payments: "none", teamShape: "solo" }), { now: NOW });
    expect(blueprint.skipped.length).toBeGreaterThan(0);
    for (const skipped of blueprint.skipped) {
      expect(blueprint.docs.some((d) => d.id === skipped.id)).toBe(false);
      expect(skipped.reason.length).toBeGreaterThan(10);
    }
  });

  it("emits a valid OpenAPI document with security schemes and paths", () => {
    const blueprint = generateBlueprint(intakeFor("booking"), { now: NOW });
    const api = blueprint.openapi as {
      openapi: string;
      info: { title: string };
      paths: Record<string, unknown>;
      components: { securitySchemes: Record<string, unknown>; schemas: Record<string, unknown> };
    };
    expect(api.openapi).toBe("3.1.0");
    expect(Object.keys(api.paths).length).toBeGreaterThan(2);
    expect(api.components.securitySchemes).toHaveProperty("sessionCookie");
    expect(Object.keys(api.components.schemas).length).toBeGreaterThan(2);
  });

  it("includes ASVS references and evidence in the security documents", () => {
    const blueprint = generateBlueprint(intakeFor("fintech", { dataSensitivity: "regulated", compliance: ["pci-dss"], payments: "subscriptions" }), { now: NOW });
    const controls = blueprint.docs.find((d) => d.id === "doc-18");
    expect(controls?.markdown).toContain("ASVS");
    expect(controls?.markdown).toContain("Evidence required");
    expect(blueprint.controls.every((c) => c.evidence.length > 20)).toBe(true);
    expect(blueprint.controls.some((c) => c.asvs.includes("V6"))).toBe(true);
  });

  it("adds a card-data control whenever payments are enabled", () => {
    const withPayments = generateBlueprint(intakeFor("ecommerce", { payments: "one-time" }), { now: NOW });
    expect(withPayments.controls.some((c) => /card data/i.test(c.control))).toBe(true);

    const without = generateBlueprint(intakeFor("ecommerce", { payments: "none" }), { now: NOW });
    expect(without.controls.some((c) => /card data/i.test(c.control))).toBe(false);
  });

  it("adds AI controls only when the product involves a model", () => {
    const ai = generateBlueprint(intakeFor("ai-app"), { now: NOW });
    expect(ai.controls.some((c) => c.category === "ai")).toBe(true);

    const crm = generateBlueprint(intakeFor("crm"), { now: NOW });
    expect(crm.controls.some((c) => c.category === "ai")).toBe(false);
  });

  it("escalates for regulated data with an independent assessment control", () => {
    const blueprint = generateBlueprint(intakeFor("healthcare", { dataSensitivity: "regulated", compliance: ["hipaa"] }), { now: NOW });
    expect(blueprint.controls.some((c) => /independent security assessment/i.test(c.control))).toBe(true);
  });

  it("flags a solo team on a critical-risk product", () => {
    const blueprint = generateBlueprint(
      intakeFor("fintech", { dataSensitivity: "regulated", compliance: ["pci-dss"], payments: "marketplace-payouts", tenancy: "multi-tenant", teamShape: "solo" }),
      { now: NOW },
    );
    expect(blueprint.gaps.some((g) => /single-person team/i.test(g.summary))).toBe(true);
  });

  it("estimates more weeks for complex products than lean ones", () => {
    const lean = generateBlueprint(intakeFor("portfolio", { dataSensitivity: "public", scaleTarget: "prototype" }), { now: NOW });
    const heavy = generateBlueprint(
      intakeFor("fintech", { dataSensitivity: "regulated", compliance: ["pci-dss", "gdpr", "soc2"], payments: "marketplace-payouts", tenancy: "multi-tenant", scaleTarget: "enterprise", integrations: ["a", "b", "c", "d", "e", "f", "g"] }),
      { now: NOW },
    );
    expect(heavy.summary.estimatedWeeks.min).toBeGreaterThan(lean.summary.estimatedWeeks.min);
    expect(heavy.summary.complexity).not.toBe(lean.summary.complexity);
  });

  it("escapes user text so it cannot break markdown tables or inject html", () => {
    const blueprint = generateBlueprint(
      intakeFor("saas", { productName: 'Evil | <script>alert(1)</script> *bold*', oneLiner: "A product with pipes | and <img src=x> and `backticks` that should be escaped." }),
      { now: NOW },
    );
    const brief = blueprint.docs.find((d) => d.id === "doc-02")!.markdown;
    // Raw tags must never survive unescaped; the backslash-escaped form is safe
    // because markdown renderers never treat it as HTML.
    expect(brief).not.toMatch(/<script>/);
    expect(brief).not.toMatch(/<img src=x>/);
    expect(brief).toContain("\\<script\\>");
    // A pipe in a table cell must be escaped or it silently creates a new column.
    expect(brief).toContain("\\|");
  });

  it("produces nine ordered, verifiable coding phases", () => {
    const blueprint = generateBlueprint(intakeFor("lms"), { now: NOW });
    const phases = buildPhases({ intake: blueprint.intake, category: getCategory("lms")!, risk: blueprint.risk, requirements: blueprint.requirements, nfrs: blueprint.nfrs, controls: blueprint.controls, gaps: blueprint.gaps, blueprint });
    expect(phases).toHaveLength(9);
    expect(phases.map((p) => p.id)).toEqual(["phase-01", "phase-02", "phase-03", "phase-04", "phase-05", "phase-06", "phase-07", "phase-08", "phase-09"]);
    for (const phase of phases) {
      expect(phase.acceptance.length).toBeGreaterThan(1);
      expect(phase.tests.length).toBeGreaterThan(0);
      expect(phase.done.length).toBeGreaterThan(10);
    }
    const doc = blueprint.docs.find((d) => d.id === "doc-29")!;
    expect(doc.markdown).toContain("phase-01");
    expect(doc.markdown).toContain("Do not create fake backend functionality");
  });

  it("includes an AGENTS.md at the root of the package", () => {
    const blueprint = generateBlueprint(intakeFor("saas"), { now: NOW });
    const agents = blueprint.docs.find((d) => d.id === "doc-30")!;
    expect(agents.markdown).toContain("AGENTS.md");
    expect(agents.markdown).toContain("Non-negotiables");
  });

  it("marks every document with a rationale and audience", () => {
    const blueprint = generateBlueprint(intakeFor("crm"), { now: NOW });
    for (const doc of blueprint.docs) {
      expect(doc.rationale.length).toBeGreaterThan(15);
      expect(["stakeholder", "engineer", "security", "operations", "contributor"]).toContain(doc.audience);
    }
  });
});
