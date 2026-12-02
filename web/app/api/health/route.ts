import { NextResponse } from "next/server";
import { countBlueprints, getStoreInfo } from "@/lib/server/db";
import { GENERATOR_VERSION } from "@/lib/generator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/health
 *
 * Reports liveness plus honest capability state: whether persistence is real
 * (SQLite) or degraded (memory), and whether AI enrichment is configured.
 * No secrets or versions of dependencies are disclosed.
 */
export async function GET(): Promise<NextResponse> {
  const store = getStoreInfo();
  return NextResponse.json(
    {
      status: "ok",
      time: new Date().toISOString(),
      generatorVersion: GENERATOR_VERSION,
      storage: { mode: store.mode, blueprintCount: store.mode === "sqlite" ? countBlueprints() : null, ...(store.reason ? { degradedReason: "persistent storage unavailable" } : {}) },
      ai: { configured: Boolean(process.env.BLUEPRINT_AI_API_KEY && process.env.BLUEPRINT_AI_PROVIDER && process.env.BLUEPRINT_AI_PROVIDER !== "mock") },
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
