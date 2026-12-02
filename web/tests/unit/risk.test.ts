import { describe, expect, it } from "vitest";
import { assessRisk } from "@/lib/domain/risk";
import { toDraft } from "@/lib/domain/validation";

const baseline = toDraft({
  categoryId: "portfolio",
  productName: "Studio",
  oneLiner: "A portfolio site for a design studio with case studies and a contact form.",
  dataSensitivity: "public",
});

describe("assessRisk", () => {
  it("scores a low-risk portfolio low", () => {
    const risk = assessRisk({ ...baseline, categoryId: "portfolio", dataSensitivity: "public", payments: "none", tenancy: "single-tenant", scaleTarget: "prototype" });
    expect(risk.tier).toBe("low");
    expect(risk.asvsLevel).toBe("L1");
  });

  it("scores a healthcare product with regulated data as critical", () => {
    const risk = assessRisk(
      toDraft({
        categoryId: "healthcare",
        dataSensitivity: "regulated",
        compliance: ["hipaa", "gdpr"],
        tenancy: "multi-tenant",
        payments: "subscriptions",
        scaleTarget: "enterprise",
        platform: "web-and-mobile",
        authMethods: ["sso-saml"],
      }),
    );
    expect(risk.tier).toBe("critical");
    expect(risk.asvsLevel).toBe("L3");
    expect(risk.score).toBeLessThanOrEqual(100);
  });

  it("is monotonic in data sensitivity", () => {
    const order = ["public", "personal", "sensitive", "regulated"] as const;
    const scores = order.map((s) => assessRisk({ ...baseline, dataSensitivity: s }).score);
    for (let i = 1; i < scores.length; i++) {
      expect(scores[i]!).toBeGreaterThan(scores[i - 1]!);
    }
  });

  it("is monotonic in scale", () => {
    const order = ["prototype", "small", "growth", "enterprise"] as const;
    const scores = order.map((s) => assessRisk({ ...baseline, scaleTarget: s }).score);
    for (let i = 1; i < scores.length; i++) {
      expect(scores[i]!).toBeGreaterThanOrEqual(scores[i - 1]!);
    }
  });

  it("raises the score for marketplace payouts versus no payments", () => {
    const none = assessRisk({ ...baseline, payments: "none", tenancy: "multi-tenant" }).score;
    const market = assessRisk({ ...baseline, payments: "marketplace-payouts", tenancy: "multi-tenant" }).score;
    expect(market).toBeGreaterThan(none);
  });

  it("always explains every point awarded", () => {
    const risk = assessRisk(toDraft({ categoryId: "fintech", dataSensitivity: "regulated", compliance: ["pci-dss"], payments: "marketplace-payouts", tenancy: "multi-tenant" }));
    const explained = risk.drivers.reduce((sum, d) => sum + d.points, 0);
    expect(explained).toBe(risk.score);
    expect(risk.drivers.every((d) => d.reason.length > 10)).toBe(true);
  });

  it("caps the score at 100", () => {
    const risk = assessRisk(
      toDraft({
        categoryId: "fintech",
        dataSensitivity: "regulated",
        compliance: ["pci-dss", "gdpr", "soc2", "hipaa"],
        payments: "marketplace-payouts",
        tenancy: "multi-tenant",
        scaleTarget: "enterprise",
        platform: "web-and-mobile",
        authMethods: ["sso-saml", "passkeys"],
        integrations: ["a", "b", "c", "d", "e", "f", "g"],
      }),
    );
    expect(risk.score).toBeLessThanOrEqual(100);
    expect(risk.score).toBeGreaterThanOrEqual(70);
  });

  it("selects control counts consistently with the ASVS level", () => {
    const l1 = assessRisk({ ...baseline, categoryId: "portfolio", dataSensitivity: "public" });
    const l3 = assessRisk(toDraft({ categoryId: "healthcare", dataSensitivity: "regulated" }));
    expect(l3.controlsRequired).toBeGreaterThan(l1.controlsRequired);
  });
});
