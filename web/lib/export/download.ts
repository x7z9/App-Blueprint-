"use client";

import type { Blueprint } from "@/lib/domain/types";
import { buildZip, packageFilename } from "./package";

/**
 * Client-side export for the static build.
 *
 * On a server deployment the browser asks `/api/blueprints/:id/export` and the
 * server streams the file. On GitHub Pages there is no server, so the same
 * pure functions that build the package server-side run here, and the result is
 * handed to the browser as a Blob. Identical bytes, different delivery.
 */

function triggerDownload(bytes: BlobPart, filename: string, type: string): void {
  const blob = new Blob([bytes], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = "noopener";
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  // Revoke on the next tick so Safari has time to start the download.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadBlueprintZip(blueprint: Blueprint): void {
  // Same builder the export route uses, so the archive is byte-identical.
  triggerDownload(new Uint8Array(buildZip(blueprint)), packageFilename(blueprint, "zip"), "application/zip");
}

export function downloadBlueprintJson(blueprint: Blueprint): void {
  triggerDownload(JSON.stringify(blueprint, null, 2), packageFilename(blueprint, "json"), "application/json");
}

export function downloadBlueprintMarkdown(blueprint: Blueprint): void {
  const combined = blueprint.docs.map((doc) => `${doc.markdown}\n`).join("\n---\n\n");
  triggerDownload(combined, packageFilename(blueprint, "md"), "text/markdown");
}
