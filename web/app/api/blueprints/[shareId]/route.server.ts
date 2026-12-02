import { NextResponse } from "next/server";
import { getBlueprintByShareId } from "@/lib/server/db";
import { enforceRateLimit, jsonError, jsonOk } from "@/lib/server/http";
import { isValidShareId } from "@/lib/server/share-id";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/blueprints/:shareId
 *
 * Returns the persisted blueprint. The share id is the capability; invalid or
 * unknown ids return the same 404 so ids cannot be probed for existence.
 */
export async function GET(request: Request, context: { params: Promise<{ shareId: string }> }): Promise<NextResponse> {
  const limit = enforceRateLimit(request, "read");
  if (!limit.ok) return limit.response;

  const { shareId } = await context.params;
  if (!isValidShareId(shareId)) {
    return jsonError(404, "not_found", "No blueprint exists for that link.");
  }

  const blueprint = getBlueprintByShareId(shareId);
  if (!blueprint) {
    return jsonError(404, "not_found", "No blueprint exists for that link.");
  }

  return jsonOk(blueprint);
}
