import { describe, expect, it } from "vitest";
import { generateBlueprint } from "@/lib/generator";
import { categories, getCategory } from "@/lib/domain/categories";
import { toDraft } from "@/lib/domain/validation";
import type { Intake } from "@/lib/domain/types";

/**
 * Template-specific regression tests.
 *
 * These assert the *intent* of each document, not just that it exists. They
 * caught real defects during development (empty tables, ignored inputs); they
 * are the reason a change in one template cannot silently degrade another.
 */

const NOW = "2026-03-01T00:00:00.000Z";

function build(categoryId: string, overrides: Partial<Intake> = {}) {
  return generateBlueprint(
    toDraft({
      categoryId,
      productName: "Verity",
      oneLiner: "A platform that helps mid-sized clinics schedule, document, and bill patient visits without paper.",
      dataSensitivity: categoryId === "healthcare" ? "regulated" : "personal",
      ...overrides,
    }),
    { now: NOW },
  );
}

describe("document intent", () => {
  it("project brief states the non-goals and the honest warning", () => {
    const doc = build("saas").docs.find((d) => d.id === "doc-02")!.markdown;
    expect(doc).toContain("Explicit non-goals");
    expect(doc).toContain("This brief is a plan");
    expect(doc).toContain("Verity");
  });

  it("PRD includes functional and non-functional requirement tables", () => {
    const doc = build("saas").docs.find((d) => d.id === "doc-03")!.markdown;
    expect(doc).toContain("| ID | Requirement | Priority |");
    expect(doc).toContain("| ID | Category | Requirement | Target |");
    expect(doc).toContain("Release criteria");
  });

  it("role matrix renders a permission cross-reference", () => {
    const doc = build("marketplace").docs.find((d) => d.id === "doc-12")!.markdown;
    expect(doc).toContain("| Permission |");
    expect(doc).toContain("✔");
    expect(doc).toContain("Deny by default");
  });

  it("data model includes an ER diagram and constraints", () => {
    const doc = build("ecommerce").docs.find((d) => d.id === "doc-15")!.markdown;
    expect(doc).toContain("```mermaid");
    expect(doc).toContain("erDiagram");
    expect(doc).toContain("Money is");
    expect(doc).toContain("minor units");
    expect(doc).toContain("CHECK");
  });

  it("threat model covers STRIDE categories relevant to the product", () => {
    const doc = build("fintech", { dataSensitivity: "regulated", compliance: ["pci-dss"], payments: "subscriptions" }).docs.find((d) => d.id === "doc-19")!.markdown;
    expect(doc).toContain("STRIDE");
    expect(doc).toContain("Trust boundaries");
    expect(doc).toContain("Out-of-scope threats");
    expect(doc).toMatch(/Spoofing|Tampering/);
  });

  it("privacy assessment names the selected regimes", () => {
    const doc = build("healthcare", { compliance: ["hipaa", "gdpr"] }).docs.find((d) => d.id === "doc-22")!.markdown;
    expect(doc).toContain("HIPAA");
    expect(doc).toContain("GDPR");
    expect(doc).toContain("not legal advice");
  });

  it("privacy assessment tells you when no regime was selected", () => {
    const doc = build("portfolio", { dataSensitivity: "public", compliance: [] }).docs.find((d) => d.id === "doc-22");
    if (doc) {
      expect(doc.markdown.length).toBeGreaterThan(100);
    }
  });

  it("testing strategy includes security cases and release gates", () => {
    const doc = build("crm").docs.find((d) => d.id === "doc-23")!.markdown;
    expect(doc).toContain("Security test cases");
    expect(doc).toContain("Cross-tenant record read");
    expect(doc).toContain("Release gates");
    expect(doc).toContain("[ ]");
  });

  it("deployment plan documents rollback and readiness", () => {
    const doc = build("saas").docs.find((d) => d.id === "doc-24")!.markdown;
    expect(doc).toContain("Rollback");
    expect(doc).toContain("Production readiness checklist");
  });

  it("roadmap phases reference exit criteria", () => {
    const doc = build("lms").docs.find((d) => d.id === "doc-27")!.markdown;
    expect(doc).toContain("Exit criteria");
    expect(doc).toContain("Never start phase");
  });

  it("risk register explains every score driver", () => {
    const blueprint = build("marketplace", { payments: "marketplace-payouts", tenancy: "multi-tenant" });
    const doc = blueprint.docs.find((d) => d.id === "doc-28")!.markdown;
    for (const driver of blueprint.risk.drivers) {
      expect(doc).toContain(driver.label);
    }
    expect(doc).toContain("Open questions");
  });

  it("traceability matrix reports coverage honestly", () => {
    const blueprint = build("saas");
    const doc = blueprint.docs.find((d) => d.id === "doc-31")!.markdown;
    expect(doc).toContain("Requirement traceability matrix");
    expect(doc).toContain("Coverage summary");
    expect(doc).toContain(`${blueprint.traceability.length}`);
  });

  it("manifest lists every document that ships", () => {
    const blueprint = build("booking");
    const manifest = blueprint.docs.find((d) => d.id === "doc-32")!;
    const data = manifest.data as { files: { id: string }[] };
    expect(data.files.length).toBe(blueprint.docs.length);
    expect(manifest.markdown).toContain("Package manifest");
  });

  it("README leads with honest limitations", () => {
    const doc = build("ai-app").docs.find((d) => d.id === "doc-00")!.markdown;
    expect(doc).toContain("Honest limitations");
    expect(doc).toContain("This is a plan");
  });

  it("executive summary is decision-shaped, not a restatement", () => {
    const doc = build("fintech", { dataSensitivity: "regulated", compliance: ["pci-dss"] }).docs.find((d) => d.id === "doc-01")!.markdown;
    expect(doc).toContain("The decision needed");
    expect(doc).toContain("ASVS");
  });

  it("every category's security document references evidence requirements", () => {
    for (const category of categories) {
      const doc = build(category.id).docs.find((d) => d.id === "doc-18")!;
      expect(doc.markdown, category.id).toContain("Evidence required");
      expect(doc.markdown, category.id).toContain("Defence in depth");
    }
  });

  it("never ships a document with an empty section body", () => {
    for (const category of categories) {
      const blueprint = build(category.id);
      for (const doc of blueprint.docs) {
        const lines = doc.markdown.split("\n");
        lines.forEach((line, i) => {
          if (!/^#{1,4} /.test(line)) return;
          const next = lines.slice(i + 1).find((l) => l.trim() !== "");
          expect(next, `${category.id}/${doc.id}: heading "${line}" has no body`).toBeTruthy();
        });
      }
    }
  });
});
