import { NextResponse } from "next/server";
import { validateIntake } from "@/lib/domain/validation";
import { generateBlueprint } from "@/lib/generator";
import { getCategory } from "@/lib/domain/categories";
import { saveBlueprint } from "@/lib/server/db";
import { enforceRateLimit, isSameOrigin, jsonError, jsonOk, readJson } from "@/lib/server/http";
import { createShareId } from "@/lib/server/share-id";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/generate
 *
 * Validates the intake, generates the blueprint package, and persists it under
 * an unguessable share id. Generation is CPU-bound and synchronous by design:
 * it must be deterministic and must not depend on a third-party provider.
 */
export async function POST(request: Request): Promise<NextResponse> {
  if (!isSameOrigin(request)) {
    return jsonError(403, "origin_rejected", "Cross-origin requests are not allowed.");
  }

  const limit = enforceRateLimit(request, "generate");
  if (!limit.ok) return limit.response;

  const body = await readJson(request, 256 * 1024);
  if (!body.ok) return body.response;

  const result = validateIntake(body.value);
  if (!result.ok || !result.intake) {
    return jsonError(422, "validation_failed", "Some answers need attention before a blueprint can be generated.", {
      details: result.issues,
    });
  }

  const category = getCategory(result.intake.categoryId);
  if (!category) {
    return jsonError(422, "unknown_category", "That category is not in the library.");
  }

  try {
    const startedAt = Date.now();
    const blueprint = generateBlueprint(result.intake);
    const shareId = createShareId();
    saveBlueprint(blueprint, shareId);

    return jsonOk({
      shareId,
      blueprintId: blueprint.id,
      generationMs: Date.now() - startedAt,
      summary: blueprint.summary,
      risk: blueprint.risk,
      docs: blueprint.docs.map((d) => ({ id: d.id, title: d.title, purpose: d.purpose, format: d.format })),
      skipped: blueprint.skipped,
      gaps: blueprint.gaps,
    });
  } catch (error) {
    // Never leak internals to the client; the correlation id links to the log.
    const id = crypto.randomUUID();
    console.error(JSON.stringify({ level: "error", event: "generate.failed", correlationId: id, message: error instanceof Error ? error.message : "unknown" }));
    return jsonError(500, "generation_failed", "The blueprint could not be generated. Please retry; if it persists, contact support with this id.", { id });
  }
}

export async function GET(): Promise<NextResponse> {
  return jsonError(405, "method_not_allowed", "Use POST to generate a blueprint.", {
    headers: { Allow: "POST" },
  });
}
