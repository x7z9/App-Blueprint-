/**
 * Domain vocabulary for Blueprint AI.
 *
 * Everything that reaches the generator is a plain, serialisable object with a
 * closed set of values, so untrusted input can be validated once at the edge
 * and then trusted inside document templates.
 */

export type Platform = "web" | "mobile" | "web-and-mobile";
export type AppStage = "idea" | "mvp" | "launched" | "scaling";
export type Tenancy = "single-tenant" | "multi-tenant" | "personal-isolated";
export type Payments = "none" | "one-time" | "subscriptions" | "marketplace-payouts";
export type AuthMethod =
  | "email-password"
  | "social-oauth"
  | "magic-link"
  | "passkeys"
  | "sso-saml"
  | "phone-otp"
  | "none";
export type DataSensitivity = "public" | "personal" | "sensitive" | "regulated";
export type ComplianceRegime = "none" | "gdpr" | "dpdp" | "hipaa" | "pci-dss" | "soc2" | "wcag-aa";
export type ScaleTarget = "prototype" | "small" | "growth" | "enterprise";
export type TeamShape = "solo" | "small-team" | "multi-team";
export type BudgetBand = "minimal" | "moderate" | "substantial";
export type RiskTier = "low" | "moderate" | "high" | "critical";

export const PLATFORMS: readonly Platform[] = ["web", "mobile", "web-and-mobile"];
export const APP_STAGES: readonly AppStage[] = ["idea", "mvp", "launched", "scaling"];
export const TENANCIES: readonly Tenancy[] = ["single-tenant", "multi-tenant", "personal-isolated"];
export const PAYMENTS: readonly Payments[] = ["none", "one-time", "subscriptions", "marketplace-payouts"];
export const AUTH_METHODS: readonly AuthMethod[] = [
  "email-password",
  "social-oauth",
  "magic-link",
  "passkeys",
  "sso-saml",
  "phone-otp",
  "none",
];
export const DATA_SENSITIVITIES: readonly DataSensitivity[] = ["public", "personal", "sensitive", "regulated"];
export const COMPLIANCE_REGIMES: readonly ComplianceRegime[] = [
  "none",
  "gdpr",
  "dpdp",
  "hipaa",
  "pci-dss",
  "soc2",
  "wcag-aa",
];
export const SCALE_TARGETS: readonly ScaleTarget[] = ["prototype", "small", "growth", "enterprise"];
export const TEAM_SHAPES: readonly TeamShape[] = ["solo", "small-team", "multi-team"];
export const BUDGET_BANDS: readonly BudgetBand[] = ["minimal", "moderate", "substantial"];

/** The raw, user-supplied intake. All fields optional while editing. */
export interface IntakeAnswers {
  categoryId: string;
  platform: Platform;
  stage: AppStage;
  productName: string;
  oneLiner: string;
  tenancy: Tenancy;
  payments: Payments;
  authMethods: AuthMethod[];
  dataSensitivity: DataSensitivity;
  compliance: ComplianceRegime[];
  scaleTarget: ScaleTarget;
  teamShape: TeamShape;
  budgetBand: BudgetBand;
  integrations: string[];
  mustHaveFeatures: string[];
  outOfScope: string[];
  notes: string;
}

/** A validated, fully-populated intake used by the generator. */
export type Intake = IntakeAnswers;

export interface ValidationIssue {
  path: string;
  message: string;
}

export interface RoleDef {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  /** True for roles that act across tenants (platform staff). */
  staff?: boolean;
}

export interface JourneyStep {
  actor: string;
  action: string;
  systemResponse: string;
}

export interface Journey {
  id: string;
  name: string;
  goal: string;
  steps: JourneyStep[];
}

export interface FieldDef {
  name: string;
  type: string;
  note?: string;
  sensitive?: boolean;
  indexed?: boolean;
}

export interface EntityDef {
  id: string;
  name: string;
  purpose: string;
  fields: FieldDef[];
  relations: { to: string; type: "1:1" | "1:N" | "N:M" | "N:1"; via?: string; note?: string }[];
}

export interface ScreenDef {
  id: string;
  name: string;
  route: string;
  purpose: string;
  roles: string[];
  states: string[];
}

export interface ThreatDef {
  id: string;
  stride: "Spoofing" | "Tampering" | "Repudiation" | "Information disclosure" | "Denial of service" | "Elevation of privilege";
  asset: string;
  threat: string;
  control: string;
  asvs: string;
  severity: RiskTier;
}

export interface MetricDef {
  name: string;
  target: string;
  source: string;
}

export interface Category {
  id: string;
  name: string;
  group: string;
  tagline: string;
  summary: string;
  typicalScale: string;
  defaultPlatform: Platform;
  roles: RoleDef[];
  journeys: Journey[];
  entities: EntityDef[];
  screens: ScreenDef[];
  businessRules: string[];
  integrations: string[];
  edgeCases: string[];
  metrics: MetricDef[];
  threats: ThreatDef[];
  complianceNotes: string[];
  /** Feature flags this category turns on by default. */
  featureHints: string[];
}

export type DocAudience = "stakeholder" | "engineer" | "security" | "operations" | "contributor";
export type DocFormat = "markdown" | "openapi" | "mermaid" | "json";

export interface GeneratedDoc {
  id: string;
  title: string;
  purpose: string;
  audience: DocAudience;
  /** Markdown body. For non-markdown docs this is a short human summary. */
  markdown: string;
  format: DocFormat;
  /** Structured payload for machine-readable artifacts (OpenAPI, manifests). */
  data?: unknown;
  /** Other doc ids that should be read first. */
  dependsOn: string[];
  /** Requirement ids this document satisfies. */
  requirements: string[];
  /** Why this document exists for this particular project. */
  rationale: string;
  version: string;
}

export interface SkippedDoc {
  id: string;
  title: string;
  reason: string;
}

export interface FunctionalRequirement {
  id: string;
  title: string;
  statement: string;
  priority: "must" | "should" | "could";
  source: string;
  acceptance: string[];
}

export interface NfrRequirement {
  id: string;
  category: "performance" | "availability" | "security" | "privacy" | "accessibility" | "reliability" | "operability" | "cost";
  statement: string;
  target: string;
  verification: string;
}

export interface SecurityControl {
  id: string;
  control: string;
  threat: string;
  category: "identity" | "access" | "data" | "input" | "infrastructure" | "ai" | "operations";
  priority: "P0" | "P1" | "P2";
  asvs: string;
  evidence: string;
}

export interface Gap {
  id: string;
  kind: "missing-requirement" | "contradiction" | "risk" | "assumption";
  severity: RiskTier;
  summary: string;
  detail: string;
  recommendation: string;
  relatedRequirements: string[];
}

export interface RiskAssessment {
  score: number;
  tier: RiskTier;
  asvsLevel: "L1" | "L2" | "L3";
  drivers: { label: string; points: number; reason: string }[];
  controlsRequired: number;
}

export interface TraceLink {
  requirementId: string;
  requirement: string;
  documents: string[];
  tests: string[];
  covered: boolean;
}

export interface BlueprintSummary {
  productName: string;
  categoryName: string;
  platform: Platform;
  riskTier: RiskTier;
  asvsLevel: RiskAssessment["asvsLevel"];
  documentCount: number;
  skippedCount: number;
  requirementCount: number;
  securityControlCount: number;
  coveragePercent: number;
  complexity: "lean" | "standard" | "complex" | "enterprise";
  estimatedWeeks: { min: number; max: number };
}

export interface Blueprint {
  schemaVersion: "1.0";
  id: string;
  createdAt: string;
  generatorVersion: string;
  intake: Intake;
  category: { id: string; name: string; group: string };
  summary: BlueprintSummary;
  risk: RiskAssessment;
  requirements: FunctionalRequirement[];
  nfrs: NfrRequirement[];
  controls: SecurityControl[];
  gaps: Gap[];
  docs: GeneratedDoc[];
  skipped: SkippedDoc[];
  traceability: TraceLink[];
  openapi: Record<string, unknown>;
}
