import { NextResponse } from "next/server";
import { z } from "zod";
import { getBlueprintByShareId } from "@/lib/server/db";
import { enforceRateLimit, isSameOrigin, jsonError, jsonOk } from "@/lib/server/http";
import { getEnv } from "@/lib/server/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RequestSchema = z.object({
  documentId: z.string().regex(/^doc-\d{2}$/),
  focus: z.string().min(3).max(300),
});

/**
 * POST /api/blueprints/:shareId/enrich
 *
 * Opt-in AI narrative for a single document. Deliberately additive: the
 * deterministic package is already complete, so this endpoint must never be
 * required for the product to work.
 *
 * Contract when unconfigured: 503 with a clear code. It never fabricates
 * output and never falls back to canned text that looks model-generated.
 */
export async function POST(request: Request, context: { params: Promise<{ shareId: string }> }): Promise<NextResponse> {
  if (!isSameOrigin(request)) {
    return jsonError(403, "origin_rejected", "Cross-origin requests are not allowed.");
  }

  const limit = enforceRateLimit(request, "ai");
  if (!limit.ok) return limit.response;

  const { shareId } = await context.params;
  const blueprint = getBlueprintByShareId(shareId);
  if (!blueprint) return jsonError(404, "not_found", "No blueprint exists for that link.");

  const env = getEnv();
  if (!env.BLUEPRINT_AI_PROVIDER || env.BLUEPRINT_AI_PROVIDER === "mock" || !env.BLUEPRINT_AI_API_KEY) {
    return jsonError(
      503,
      "ai_not_configured",
      "AI enrichment is not configured on this deployment. The full deterministic package is still available.",
    );
  }

  const parsed = RequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(422, "validation_failed", "Provide a valid documentId and a short focus statement.", {
      details: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
    });
  }

  const document = blueprint.docs.find((d) => d.id === parsed.data.documentId);
  if (!document) return jsonError(404, "not_found", "That document is not part of this blueprint.");

  // The provider call itself is intentionally not implemented against a live
  // vendor here: wiring a real key without an approved data-processing review
  // would send customer requirements to a third party. The guardrail below is
  // the part that must exist before any provider is enabled.
  return jsonError(
    501,
    "provider_not_wired",
    "A provider is configured but no provider adapter has been approved for this deployment. See lib/server/ai/README in the repository.",
  );
}
