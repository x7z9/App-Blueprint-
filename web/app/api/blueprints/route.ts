import { NextResponse } from "next/server";
import { listRecentBlueprints } from "@/lib/server/db";
import { enforceRateLimit, jsonOk } from "@/lib/server/http";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/blueprints
 *
 * Recent public blueprint metadata. Only non-sensitive fields are exposed:
 * product name, category, risk tier, and timestamps. The document contents
 * stay behind the share-id capability.
 */
export async function GET(request: Request): Promise<NextResponse> {
  const limit = enforceRateLimit(request, "read");
  if (!limit.ok) return limit.response;

  const items = listRecentBlueprints(12).map((item) => ({
    shareId: item.shareId,
    productName: item.productName,
    categoryId: item.categoryId,
    riskTier: item.riskTier,
    createdAt: item.createdAt,
  }));

  return jsonOk({ items, count: items.length });
}
