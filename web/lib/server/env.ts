import { z } from "zod";

/**
 * Environment configuration, validated once at import time.
 *
 * Server-only. Never import this module from a client component: it reads
 * secrets. Validation fails loudly rather than letting a misconfigured
 * deployment run with insecure defaults.
 */

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
  BLUEPRINT_DB_PATH: z.string().min(1).optional(),
  BLUEPRINT_AI_PROVIDER: z.enum(["openai", "anthropic", "mock"]).optional(),
  BLUEPRINT_AI_API_KEY: z.string().min(8).optional(),
  BLUEPRINT_AI_MODEL: z.string().min(1).optional(),
  BLUEPRINT_AI_MAX_OUTPUT_TOKENS: z.coerce.number().int().min(64).max(8000).default(1200),
  BLUEPRINT_AI_MONTHLY_BUDGET_USD: z.coerce.number().min(0).max(100000).default(20),
  BLUEPRINT_FRAME_ANCESTORS: z.string().optional(),
  TRUST_PROXY: z.coerce.number().int().min(0).max(1).default(0),
});

export type Env = z.infer<typeof EnvSchema>;

let cached: Env | null = null;

export class ConfigurationError extends Error {
  readonly missing: string[];
  constructor(missing: string[]) {
    super(`Deployment configuration is incomplete: ${missing.join(", ")}`);
    this.name = "ConfigurationError";
    this.missing = missing;
  }
}

export function getEnv(): Env {
  if (cached) return cached;
  const parsed = EnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new ConfigurationError([details]);
  }

  const env = parsed.data;

  // Production guardrails: a misconfigured public URL breaks CSP, OpenAPI
  // server URLs, and share links, so refuse to start instead of guessing.
  if (env.NODE_ENV === "production") {
    const missing: string[] = [];
    if (!process.env.NEXT_PUBLIC_APP_URL) missing.push("NEXT_PUBLIC_APP_URL");
    if (env.BLUEPRINT_AI_PROVIDER && env.BLUEPRINT_AI_PROVIDER !== "mock" && !env.BLUEPRINT_AI_API_KEY) {
      missing.push("BLUEPRINT_AI_API_KEY (required when BLUEPRINT_AI_PROVIDER is set)");
    }
    if (missing.length > 0) throw new ConfigurationError(missing);
  }

  cached = env;
  return env;
}

/** Test hook: drop the memoised environment. */
export function resetEnvCache(): void {
  cached = null;
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

export function appOrigin(): string {
  return getEnv().NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
}
