import { NextResponse } from "next/server";
import { getBlueprintByShareId } from "@/lib/server/db";
import { buildZip, packageFilename } from "@/lib/export/package";
import { enforceRateLimit, jsonError } from "@/lib/server/http";
import { isValidShareId } from "@/lib/server/share-id";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const FORMATS = new Set(["zip", "json", "md"]);

/**
 * GET /api/blueprints/:shareId/export?format=zip|json|md
 *
 * Streams the package as a download. Content-Disposition uses an ASCII
 * filename plus RFC 5987 encoding so unusual product names are safe.
 */
export async function GET(request: Request, context: { params: Promise<{ shareId: string }> }): Promise<NextResponse> {
  const limit = enforceRateLimit(request, "download");
  if (!limit.ok) return limit.response;

  const { shareId } = await context.params;
  if (!isValidShareId(shareId)) {
    return jsonError(404, "not_found", "No blueprint exists for that link.");
  }

  const blueprint = getBlueprintByShareId(shareId);
  if (!blueprint) {
    return jsonError(404, "not_found", "No blueprint exists for that link.");
  }

  const url = new URL(request.url);
  const format = (url.searchParams.get("format") ?? "zip").toLowerCase();
  if (!FORMATS.has(format)) {
    return jsonError(400, "unsupported_format", "Supported export formats are zip, json, and md.");
  }

  if (format === "json") {
    return new NextResponse(JSON.stringify(blueprint, null, 2), {
      headers: downloadHeaders(packageFilename(blueprint, "json"), "application/json; charset=utf-8"),
    });
  }

  if (format === "md") {
    const combined = blueprint.docs.map((d) => `${d.markdown}\n`).join("\n---\n\n");
    return new NextResponse(combined, {
      headers: downloadHeaders(packageFilename(blueprint, "md"), "text/markdown; charset=utf-8"),
    });
  }

  const zip = buildZip(blueprint);
  const name = packageFilename(blueprint, "zip");
  return new NextResponse(new Uint8Array(zip), {
    headers: downloadHeaders(name, "application/zip"),
  });
}

function downloadHeaders(name: string, contentType: string): Record<string, string> {
  const ascii = name.replace(/[^A-Za-z0-9._-]/g, "-");
  return {
    "Content-Type": contentType,
    "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(name)}`,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
}
