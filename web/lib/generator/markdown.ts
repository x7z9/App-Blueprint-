/**
 * Markdown assembly helpers.
 *
 * Documents are built from untrusted-adjacent strings (product names, user
 * features). Anything user-supplied is passed through `escapeMd` so it cannot
 * break table cells, create links, or inject HTML.
 */

export function escapeMd(input: string): string {
  return String(input)
    .replace(/\\/g, "\\\\")
    .replace(/([`*_{}[\]()#+!|<>])/g, "\\$1")
    .replace(/\r?\n/g, " ");
}

export function table(headers: string[], rows: string[][]): string {
  const head = `| ${headers.map(escapeMd).join(" | ")} |`;
  const divider = `| ${headers.map((h) => "-".repeat(Math.max(3, Math.min(h.length, 12)))).join(" | ")} |`;
  const body = rows.map((row) => `| ${row.map((cell) => escapeMd(cell)).join(" | ")} |`).join("\n");
  return [head, divider, body].filter(Boolean).join("\n");
}

export function bullets(items: string[]): string {
  return items.map((item) => `- ${escapeMd(item)}`).join("\n");
}

export function numbered(items: string[]): string {
  return items.map((item, i) => `${i + 1}. ${escapeMd(item)}`).join("\n");
}

export function checklist(items: { text: string; meta?: string }[]): string {
  return items.map((item) => `- [ ] ${escapeMd(item.text)}${item.meta ? ` — _${escapeMd(item.meta)}_` : ""}`).join("\n");
}

export function heading(text: string, level = 2): string {
  return `${"#".repeat(Math.max(1, Math.min(level, 6)))} ${escapeMd(text)}`;
}

export function meta(rows: [string, string][]): string {
  return rows.map(([k, v]) => `**${k}:** ${v}`).join("  \n");
}

export function mermaid(source: string | string[]): string {
  const body = Array.isArray(source) ? source.join("\n") : source;
  return ["```mermaid", body.trim(), "```"].join("\n");
}

export function code(language: string, source: string): string {
  return ["```" + language, source.trim(), "```"].join("\n");
}

export function callout(kind: "note" | "warning" | "important", text: string): string {
  return `> **${kind.toUpperCase()}** — ${text}`;
}

export function section(title: string, body: string, level = 2): string {
  return `${heading(title, level)}\n\n${body.trim()}`;
}

export function joinSections(parts: (string | null | undefined | false)[]): string {
  return parts.filter((p): p is string => Boolean(p && p.trim())).join("\n\n");
}
