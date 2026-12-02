import type { Intake, RiskAssessment, RiskTier } from "@/lib/domain/types";
import { getCategory } from "@/lib/domain/categories";

/**
 * Transparent, deterministic risk scoring.
 *
 * Every point is attributable to an input and shown in the UI. This is a
 * planning heuristic that selects control depth (and the ASVS target level);
 * it is not a certification and must be reviewed by a human for regulated work.
 */

const TIERS: { min: number; tier: RiskTier; asvs: RiskAssessment["asvsLevel"] }[] = [
  { min: 70, tier: "critical", asvs: "L3" },
  { min: 50, tier: "high", asvs: "L3" },
  { min: 30, tier: "moderate", asvs: "L2" },
  { min: 0, tier: "low", asvs: "L1" },
];

const HIGH_RISK_CATEGORIES = new Set(["fintech", "healthcare", "marketplace"]);

export function assessRisk(intake: Intake): RiskAssessment {
  const drivers: RiskAssessment["drivers"] = [];
  const add = (label: string, points: number, reason: string) => {
    if (points > 0) drivers.push({ label, points, reason });
  };

  const category = getCategory(intake.categoryId);
  if (category && HIGH_RISK_CATEGORIES.has(category.id)) {
    add("Category risk", 25, `${category.name} products handle money, health data, or third-party funds by definition.`);
  } else if (category) {
    add("Category risk", 8, `${category.name} handles standard business or consumer data.`);
  }

  const sensitivityPoints: Record<Intake["dataSensitivity"], number> = {
    public: 0,
    personal: 8,
    sensitive: 18,
    regulated: 30,
  };
  add("Data sensitivity", sensitivityPoints[intake.dataSensitivity], `Declared data classification is "${intake.dataSensitivity}".`);

  const compliancePoints = intake.compliance.filter((c) => c !== "none").length;
  add("Regulatory scope", Math.min(compliancePoints * 6, 18), `${compliancePoints} compliance regime(s) selected create audit and evidence obligations.`);

  const paymentPoints: Record<Intake["payments"], number> = {
    none: 0,
    "one-time": 6,
    subscriptions: 8,
    "marketplace-payouts": 16,
  };
  add("Money movement", paymentPoints[intake.payments], `Payment model "${intake.payments}" expands the money-correctness and PCI surface.`);

  const tenancyPoints: Record<Intake["tenancy"], number> = {
    "personal-isolated": 4,
    "single-tenant": 2,
    "multi-tenant": 12,
  };
  add("Tenant isolation", tenancyPoints[intake.tenancy], `"${intake.tenancy}" tenancy means isolation bugs expose other customers' data.`);

  const authPoints = intake.authMethods.includes("sso-saml") ? 8 : intake.authMethods.includes("none") ? 0 : 4;
  add("Identity complexity", authPoints, `Sign-in methods: ${intake.authMethods.join(", ")}.`);

  const scalePoints: Record<Intake["scaleTarget"], number> = {
    prototype: 0,
    small: 2,
    growth: 8,
    enterprise: 14,
  };
  add("Scale target", scalePoints[intake.scaleTarget], `Target scale "${intake.scaleTarget}" raises reliability and availability expectations.`);

  if (intake.platform === "web-and-mobile") add("Multi-surface delivery", 5, "Web and mobile surfaces double the authentication, release, and test matrix.");

  const score = Math.min(100, drivers.reduce((sum, d) => sum + d.points, 0));
  const tierIndex = TIERS.findIndex((t) => score >= t.min);
  const tier = TIERS[tierIndex === -1 ? TIERS.length - 1 : tierIndex]!;

  return {
    score,
    tier: tier.tier,
    asvsLevel: tier.asvs,
    drivers,
    // Control depth grows with risk; the generator emits this many priority controls.
    controlsRequired: tier.asvs === "L3" ? 26 : tier.asvs === "L2" ? 20 : 14,
  };
}

export function riskTierLabel(tier: RiskTier): string {
  return { low: "Low", moderate: "Moderate", high: "High", critical: "Critical" }[tier];
}
