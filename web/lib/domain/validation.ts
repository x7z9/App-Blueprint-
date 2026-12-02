import { getCategory } from "@/lib/domain/categories";
import { normaliseText } from "@/lib/security/text";
import {
  APP_STAGES,
  AUTH_METHODS,
  BUDGET_BANDS,
  COMPLIANCE_REGIMES,
  DATA_SENSITIVITIES,
  PAYMENTS,
  PLATFORMS,
  SCALE_TARGETS,
  TEAM_SHAPES,
  TENANCIES,
  type AppStage,
  type AuthMethod,
  type BudgetBand,
  type ComplianceRegime,
  type DataSensitivity,
  type Intake,
  type Payments,
  type Platform,
  type ScaleTarget,
  type TeamShape,
  type Tenancy,
  type ValidationIssue,
} from "@/lib/domain/types";

export const LIMITS = {
  productName: 80,
  oneLiner: 220,
  notes: 2000,
  listItem: 80,
  listItems: 12,
} as const;

export interface ValidationResult {
  ok: boolean;
  issues: ValidationIssue[];
  intake: Intake | null;
}

const ISSUE = (path: string, message: string): ValidationIssue => ({ path, message });

function asEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.includes(value as T) ? (value as T) : fallback;
}

function normaliseStringList(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of value.slice(0, 40)) {
    if (typeof raw !== "string") continue;
    const item = normaliseText(raw, LIMITS.listItem);
    if (!item) continue;
    const key = item.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
    if (out.length >= limit) break;
  }
  return out;
}

function normaliseEnumList<T extends string>(value: unknown, allowed: readonly T[], limit: number): T[] {
  if (!Array.isArray(value)) return [];
  const set = new Set<T>();
  for (const raw of value.slice(0, 20)) {
    if (allowed.includes(raw as T)) set.add(raw as T);
    if (set.size >= limit) break;
  }
  return Array.from(set);
}

/**
 * Validate and normalise raw intake input.
 *
 * This is the single trust boundary for user input: nothing downstream
 * should have to re-check types. Unknown fields are dropped by construction.
 */
export function validateIntake(raw: unknown): ValidationResult {
  const issues: ValidationIssue[] = [];
  const input = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};

  const categoryId = typeof input.categoryId === "string" ? input.categoryId : "";
  const category = getCategory(categoryId);
  if (!categoryId) issues.push(ISSUE("categoryId", "Choose an application category."));
  else if (!category) issues.push(ISSUE("categoryId", "That category is not in the library."));

  const productName = normaliseText(input.productName, LIMITS.productName);
  if (productName.length < 2) issues.push(ISSUE("productName", "Give the product a name (2 to 80 characters)."));

  const oneLiner = normaliseText(input.oneLiner, LIMITS.oneLiner);
  if (oneLiner.length < 12) {
    issues.push(ISSUE("oneLiner", "Describe the product in one sentence (at least 12 characters)."));
  }

  const platform = asEnum<Platform>(input.platform, PLATFORMS, category?.defaultPlatform ?? "web");
  const stage = asEnum<AppStage>(input.stage, APP_STAGES, "mvp");
  const tenancy = asEnum<Tenancy>(input.tenancy, TENANCIES, "single-tenant");
  const payments = asEnum<Payments>(input.payments, PAYMENTS, "none");
  const dataSensitivity = asEnum<DataSensitivity>(input.dataSensitivity, DATA_SENSITIVITIES, "personal");
  const scaleTarget = asEnum<ScaleTarget>(input.scaleTarget, SCALE_TARGETS, "small");
  const teamShape = asEnum<TeamShape>(input.teamShape, TEAM_SHAPES, "small-team");
  const budgetBand = asEnum<BudgetBand>(input.budgetBand, BUDGET_BANDS, "moderate");

  const authMethods = normaliseEnumList<AuthMethod>(input.authMethods, AUTH_METHODS, AUTH_METHODS.length);
  if (authMethods.length === 0) authMethods.push("email-password");

  const compliance = normaliseEnumList<ComplianceRegime>(input.compliance, COMPLIANCE_REGIMES, COMPLIANCE_REGIMES.length);

  const integrations = normaliseStringList(input.integrations, LIMITS.listItems);
  const mustHaveFeatures = normaliseStringList(input.mustHaveFeatures, LIMITS.listItems);
  const outOfScope = normaliseStringList(input.outOfScope, LIMITS.listItems);
  const notes = normaliseText(input.notes, LIMITS.notes);

  // Semantic contradictions, not string errors.
  if (dataSensitivity === "regulated" && compliance.filter((c) => c !== "none" && c !== "wcag-aa").length === 0) {
    issues.push(ISSUE("compliance", "Regulated data was selected but no regime is specified. Choose at least one regime or lower the sensitivity."));
  }
  if (payments === "marketplace-payouts" && tenancy !== "multi-tenant") {
    issues.push(ISSUE("tenancy", "Marketplace payouts require multi-tenant isolation. Enable multi-tenancy or change the payment model."));
  }
  if (category?.id === "healthcare" && dataSensitivity !== "regulated" && dataSensitivity !== "sensitive") {
    issues.push(ISSUE("dataSensitivity", "Healthcare products must declare sensitive or regulated data."));
  }
  if (authMethods.includes("none") && authMethods.length > 1) {
    issues.push(ISSUE("authMethods", "Remove 'no authentication' before selecting other sign-in methods."));
  }

  const intake: Intake = {
    categoryId,
    platform,
    stage,
    productName,
    oneLiner,
    tenancy,
    payments,
    authMethods,
    dataSensitivity,
    compliance,
    scaleTarget,
    teamShape,
    budgetBand,
    integrations,
    mustHaveFeatures,
    outOfScope,
    notes,
  };

  return { ok: issues.length === 0, issues, intake: issues.length === 0 ? intake : null };
}

/** A permissive draft used for autosaving while the wizard is in progress. */
export function toDraft(raw: unknown): Intake {
  const result = validateIntake({ ...(typeof raw === "object" && raw !== null ? raw : {}), categoryId: (raw as Record<string, unknown>)?.categoryId ?? "saas" });
  if (result.intake) return result.intake;
  const input = (typeof raw === "object" && raw !== null ? raw : {}) as Record<string, unknown>;
  return {
    categoryId: typeof input.categoryId === "string" ? input.categoryId : "saas",
    platform: asEnum<Platform>(input.platform, PLATFORMS, "web"),
    stage: asEnum<AppStage>(input.stage, APP_STAGES, "idea"),
    productName: normaliseText(input.productName, LIMITS.productName),
    oneLiner: normaliseText(input.oneLiner, LIMITS.oneLiner),
    tenancy: asEnum<Tenancy>(input.tenancy, TENANCIES, "single-tenant"),
    payments: asEnum<Payments>(input.payments, PAYMENTS, "none"),
    authMethods: normaliseEnumList<AuthMethod>(input.authMethods, AUTH_METHODS, 7),
    dataSensitivity: asEnum<DataSensitivity>(input.dataSensitivity, DATA_SENSITIVITIES, "personal"),
    compliance: normaliseEnumList<ComplianceRegime>(input.compliance, COMPLIANCE_REGIMES, 7),
    scaleTarget: asEnum<ScaleTarget>(input.scaleTarget, SCALE_TARGETS, "small"),
    teamShape: asEnum<TeamShape>(input.teamShape, TEAM_SHAPES, "small-team"),
    budgetBand: asEnum<BudgetBand>(input.budgetBand, BUDGET_BANDS, "moderate"),
    integrations: normaliseStringList(input.integrations, LIMITS.listItems),
    mustHaveFeatures: normaliseStringList(input.mustHaveFeatures, LIMITS.listItems),
    outOfScope: normaliseStringList(input.outOfScope, LIMITS.listItems),
    notes: normaliseText(input.notes, LIMITS.notes),
  };
}
