import type { Blueprint } from "@/lib/domain/types";
import { csvCell, slugify } from "@/lib/security/text";
import { fileSlug } from "@/lib/generator/documents/meta";
import { createZip } from "./zip";

/**
 * Build the downloadable project package.
 *
 * Layout mirrors how a real team consumes the output:
 *   README.md
 *   manifest.json
 *   docs/*.md
 *   api/openapi.json
 *   security/controls.csv
 *   requirements/*.csv
 *   prompts/*.md
 *   AGENTS.md
 */

export interface ExportFile {
  path: string;
  content: string;
}

export function buildPackageFiles(blueprint: Blueprint): ExportFile[] {
  const files: ExportFile[] = [];
  const slug = slugify(blueprint.intake.productName);

  files.push({ path: "README.md", content: blueprint.docs.find((d) => d.id === "doc-00")?.markdown ?? "# Blueprint" });
  files.push({
    path: "manifest.json",
    content: JSON.stringify(
      {
        project: blueprint.intake.productName,
        blueprintId: blueprint.id,
        createdAt: blueprint.createdAt,
        generator: `blueprint-ai ${blueprint.generatorVersion}`,
        schemaVersion: blueprint.schemaVersion,
        summary: blueprint.summary,
        files: blueprint.docs.map((d) => ({ path: `docs/${fileSlug(d.id, d.title)}`, title: d.title, format: d.format, dependsOn: d.dependsOn })),
        skipped: blueprint.skipped,
      },
      null,
      2,
    ),
  });

  for (const doc of blueprint.docs) {
    if (doc.id === "doc-30") continue; // emitted at the repository root
    files.push({ path: `docs/${fileSlug(doc.id, doc.title)}`, content: doc.markdown });
  }

  const agents = blueprint.docs.find((d) => d.id === "doc-30");
  if (agents) files.push({ path: "AGENTS.md", content: agents.markdown });

  files.push({ path: "api/openapi.json", content: JSON.stringify(blueprint.openapi, null, 2) });

  files.push({ path: "security/controls.csv", content: toCsv(["id", "control", "priority", "asvs", "threat", "evidence"], blueprint.controls.map((c) => [c.id, c.control, c.priority, c.asvs, c.threat, c.evidence])) });
  files.push({ path: "requirements/functional.csv", content: toCsv(["id", "title", "statement", "priority", "source"], blueprint.requirements.map((r) => [r.id, r.title, r.statement, r.priority, r.source])) });
  files.push({ path: "requirements/non-functional.csv", content: toCsv(["id", "category", "statement", "target", "verification"], blueprint.nfrs.map((n) => [n.id, n.category, n.statement, n.target, n.verification])) });
  files.push({ path: "requirements/traceability.csv", content: toCsv(["requirement", "documents", "tests", "covered"], blueprint.traceability.map((t) => [t.requirementId, t.documents.join(" | "), t.tests.join(" | "), t.covered ? "yes" : "no"])) });
  files.push({ path: "risks/gaps.csv", content: toCsv(["id", "kind", "severity", "summary", "recommendation"], blueprint.gaps.map((g) => [g.id, g.kind, g.severity, g.summary, g.recommendation])) });
  files.push({ path: "data/blueprint.json", content: JSON.stringify(blueprint, null, 2) });

  files.push({
    path: `prompts/00-usage.md`,
    content: [
      `# How to use the prompts for ${blueprint.intake.productName}`,
      "",
      "Run one phase per agent session, in order. Do not begin the next phase until the previous phase's acceptance criteria have evidence.",
      "",
      ...blueprint.docs
        .filter((d) => d.id === "doc-29")
        .map(() => "See `docs/16-coding-prompts.md` for the nine phase prompts."),
      "",
      "Read `AGENTS.md` at the repository root before any agent work begins.",
    ].join("\n"),
  });

  // Guard against archive path issues from unusual product names.
  return files.map((f) => ({ ...f, path: f.path.replace(/\/{2,}/g, "/") })).filter((f) => !f.path.includes(".."));
}

export function toCsv(headers: string[], rows: unknown[][]): string {
  return [headers.map(csvCell).join(","), ...rows.map((row) => row.map(csvCell).join(","))].join("\r\n") + "\r\n";
}

export function buildZip(blueprint: Blueprint): Uint8Array {
  const files = buildPackageFiles(blueprint);
  return createZip(
    files.map((f) => ({ name: f.path, content: f.content })),
    new Date(blueprint.createdAt),
  );
}

export function packageFilename(blueprint: Blueprint, extension: string): string {
  return `${slugify(blueprint.intake.productName)}-blueprint.${extension}`;
}
