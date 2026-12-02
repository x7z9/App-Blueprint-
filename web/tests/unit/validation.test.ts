import { describe, expect, it } from "vitest";
import { validateIntake, toDraft, LIMITS } from "@/lib/domain/validation";

const valid = {
  categoryId: "saas",
  platform: "web",
  stage: "mvp",
  productName: "Fieldnote",
  oneLiner: "A scheduling tool that lets independent physiotherapists manage home visits and invoices.",
  tenancy: "multi-tenant",
  payments: "subscriptions",
  authMethods: ["email-password", "passkeys"],
  dataSensitivity: "personal",
  compliance: ["gdpr"],
  scaleTarget: "growth",
  teamShape: "small-team",
  budgetBand: "moderate",
  integrations: ["Stripe"],
  mustHaveFeatures: ["calendar sync"],
  outOfScope: ["native apps"],
  notes: "Prior attempt failed on billing.",
};

describe("validateIntake", () => {
  it("accepts a well-formed intake and returns it", () => {
    const result = validateIntake(valid);
    expect(result.ok).toBe(true);
    expect(result.intake?.productName).toBe("Fieldnote");
    expect(result.intake?.authMethods).toEqual(["email-password", "passkeys"]);
  });

  it("rejects an unknown category", () => {
    const result = validateIntake({ ...valid, categoryId: "not-a-category" });
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.path === "categoryId")).toBe(true);
  });

  it("rejects a missing product name and a too-short one-liner", () => {
    const result = validateIntake({ ...valid, productName: " ", oneLiner: "too short" });
    expect(result.ok).toBe(false);
    expect(result.issues.map((i) => i.path)).toEqual(expect.arrayContaining(["productName", "oneLiner"]));
  });

  it("clamps over-long strings to the documented limits", () => {
    const result = validateIntake({ ...valid, productName: "x".repeat(500), oneLiner: "y".repeat(900) });
    expect(result.intake?.productName.length).toBe(LIMITS.productName);
    expect(result.intake?.oneLiner.length).toBe(LIMITS.oneLiner);
  });

  it("strips control characters and collapses whitespace", () => {
    const result = validateIntake({ ...valid, productName: "Field\u0000note\u202E   Pro" });
    expect(result.intake?.productName).toBe("Fieldnote Pro");
  });

  it("drops unknown fields rather than passing them through", () => {
    const result = validateIntake({ ...valid, isAdmin: true, role: "owner" });
    expect(result.intake).not.toHaveProperty("isAdmin");
    expect(result.intake).not.toHaveProperty("role");
  });

  it("de-duplicates list values case-insensitively", () => {
    const result = validateIntake({ ...valid, integrations: ["Stripe", "stripe", "SendGrid"] });
    expect(result.intake?.integrations).toEqual(["Stripe", "SendGrid"]);
  });

  it("caps list length", () => {
    const result = validateIntake({ ...valid, integrations: Array.from({ length: 40 }, (_, i) => `tool-${i}`) });
    expect(result.intake?.integrations.length).toBe(LIMITS.listItems);
  });

  it("flags regulated data with no compliance regime", () => {
    const result = validateIntake({ ...valid, dataSensitivity: "regulated", compliance: [] });
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.path === "compliance")).toBe(true);
  });

  it("flags marketplace payouts without multi-tenancy", () => {
    const result = validateIntake({ ...valid, payments: "marketplace-payouts", tenancy: "single-tenant" });
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.path === "tenancy")).toBe(true);
  });

  it("requires healthcare products to declare sensitive data", () => {
    const result = validateIntake({ ...valid, categoryId: "healthcare", dataSensitivity: "public" });
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.path === "dataSensitivity")).toBe(true);
  });

  it("rejects 'no authentication' combined with other methods", () => {
    const result = validateIntake({ ...valid, authMethods: ["none", "passkeys"] });
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.path === "authMethods")).toBe(true);
  });

  it("is not vulnerable to prototype pollution keys", () => {
    const payload = JSON.parse('{"__proto__":{"isAdmin":true},"constructor":{"x":1},"categoryId":"saas","productName":"Ab","oneLiner":"A sentence long enough to pass validation."}');
    const result = validateIntake(payload);
    expect(({} as Record<string, unknown>).isAdmin).toBeUndefined();
    expect(result.intake).not.toBeNull();
  });

  it("never throws on hostile input types", () => {
    for (const hostile of [null, undefined, 42, "string", [], { productName: {} }, { authMethods: "passkeys" }]) {
      expect(() => validateIntake(hostile)).not.toThrow();
    }
  });

  it("falls back to the category default platform", () => {
    const result = validateIntake({ ...valid, categoryId: "portfolio", platform: "nonsense" });
    expect(result.intake?.platform).toBe("web");
  });
});

describe("toDraft", () => {
  it("always returns a complete object even from empty input", () => {
    const draft = toDraft({});
    expect(draft.categoryId).toBe("saas");
    expect(Array.isArray(draft.integrations)).toBe(true);
    expect(typeof draft.oneLiner).toBe("string");
  });
});
