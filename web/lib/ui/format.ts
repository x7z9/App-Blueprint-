/** Display formatting helpers shared by server and client components. */

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function titleCase(value: string): string {
  return value
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export const PLATFORM_LABEL: Record<string, string> = {
  web: "Web",
  mobile: "Mobile",
  "web-and-mobile": "Web + mobile",
};

export const AUTH_LABEL: Record<string, string> = {
  "email-password": "Email and password",
  "social-oauth": "Social sign-in",
  "magic-link": "Magic link",
  passkeys: "Passkeys",
  "sso-saml": "SSO / SAML",
  "phone-otp": "Phone OTP",
  none: "No authentication",
};

export const PAYMENT_LABEL: Record<string, string> = {
  none: "No payments",
  "one-time": "One-time payments",
  subscriptions: "Subscriptions",
  "marketplace-payouts": "Marketplace payouts",
};

export const SENSITIVITY_LABEL: Record<string, string> = {
  public: "Public",
  personal: "Personal",
  sensitive: "Sensitive",
  regulated: "Regulated",
};

export const TENANCY_LABEL: Record<string, string> = {
  "single-tenant": "Single tenant",
  "multi-tenant": "Multi-tenant",
  "personal-isolated": "Personal, isolated",
};

export const STAGE_LABEL: Record<string, string> = {
  idea: "Idea",
  mvp: "MVP",
  launched: "Launched",
  scaling: "Scaling",
};

export const SCALE_LABEL: Record<string, string> = {
  prototype: "Prototype",
  small: "Small",
  growth: "Growth",
  enterprise: "Enterprise",
};

export const TEAM_LABEL: Record<string, string> = {
  solo: "Solo",
  "small-team": "Small team",
  "multi-team": "Multiple teams",
};

export const BUDGET_LABEL: Record<string, string> = {
  minimal: "Minimal",
  moderate: "Moderate",
  substantial: "Substantial",
};

export const COMPLIANCE_LABEL: Record<string, string> = {
  none: "None",
  gdpr: "GDPR",
  dpdp: "India DPDP",
  hipaa: "HIPAA",
  "pci-dss": "PCI DSS",
  soc2: "SOC 2",
  "wcag-aa": "WCAG 2.2 AA",
};
