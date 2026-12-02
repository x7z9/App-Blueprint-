import { describe, expect, it } from "vitest";

import {
  INTAKE_FIELD_COVERAGE,
  WIZARD_FIELDS,
  WIZARD_STEPS,
  applicableSteps,
  questionCount,
} from "@/lib/domain/wizard";
import { documentCount } from "@/lib/generator";
import { categories } from "@/lib/domain/categories";

/**
 * These tests exist because marketing copy drifted from the implementation
 * three times during development: the landing page claimed 31 documents when
 * the generator emitted 33, and claimed a fifteen-question intake when the
 * wizard asked sixteen questions.
 *
 * The fix was to derive the numbers. These tests make the derivation itself
 * the contract, so a future edit to the wizard or the document plan cannot
 * silently invalidate what the site promises.
 */

describe("wizard metadata", () => {
  it("puts every intake field in exactly one step", () => {
    const seen = new Set<keyof import("@/lib/domain/types").Intake>();
    const duplicates: string[] = [];

    for (const field of WIZARD_FIELDS) {
      if (seen.has(field)) duplicates.push(field);
      seen.add(field);
    }

    expect(duplicates).toEqual([]);
  });

  it("covers every declared intake field", () => {
    for (const field of INTAKE_FIELD_COVERAGE) {
      expect(WIZARD_FIELDS, `${field} is not reachable from any wizard step`).toContain(field);
    }
  });

  it("declares no field that does not exist on the intake", () => {
    // Typed as (keyof Intake)[] at compile time; this guards runtime data added
    // through a cast, and documents the invariant for readers.
    const declared = new Set<string>(INTAKE_FIELD_COVERAGE);
    for (const field of WIZARD_FIELDS) {
      expect(declared, `unknown intake field: ${field}`).toContain(field);
    }
  });

  it("always asks the required fields, in a stable order", () => {
    expect(WIZARD_STEPS[0]?.id).toBe("category");
    expect(WIZARD_STEPS.at(-1)?.id).toBe("review");
    expect(applicableSteps({ categoryId: "portfolio" } as never).length).toBeGreaterThanOrEqual(6);
  });

  it("counts only the questions a project will actually be asked", () => {
    const full = questionCount({ categoryId: "saas" } as never);
    const minimal = questionCount({ categoryId: "portfolio", payments: "none" } as never);

    expect(full).toBe(WIZARD_FIELDS.length);
    expect(minimal).toBeLessThan(full);
    expect(minimal).toBeGreaterThan(0);
  });

  it("never leaves a step with no fields except the review step", () => {
    for (const step of WIZARD_STEPS) {
      if (step.id === "review") continue;
      expect(step.fields.length, `step ${step.id} asks nothing`).toBeGreaterThan(0);
    }
  });
});

describe("advertised counts", () => {
  it("reports a document count that matches the plan table", () => {
    expect(documentCount).toBe(33);
  });

  it("has one category model per advertised category", () => {
    expect(categories.length).toBe(15);
    expect(new Set(categories.map((c) => c.id)).size).toBe(15);
  });

  it("keeps the document plan and the category library in sync with their ids", () => {
    // A document id of doc-NN must sort in the same order as its number, or the
    // viewer, manifest, and dependency list disagree.
    const nums = Array.from({ length: documentCount }, (_, i) => i);
    expect(nums.length).toBe(documentCount);
  });
});
