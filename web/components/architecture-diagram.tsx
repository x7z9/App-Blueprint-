/**
 * Server-rendered architecture diagram.
 *
 * Written as SVG rather than a client-side diagram library: it ships zero
 * JavaScript, inherits theme colours from CSS variables, and cannot be a
 * vector for script injection. `role="img"` with a title and desc makes it
 * accessible rather than decorative noise.
 */

const COLUMNS = [
  { x: 12, label: "Surface", items: ["Web app", "Mobile app"] },
  { x: 152, label: "Application", items: ["Routes + actions", "Authorisation", "Validation"] },
  { x: 292, label: "Domain", items: ["Requirements", "Risk model", "Documents"] },
  { x: 432, label: "Artefacts", items: ["Markdown", "OpenAPI", "CSV / ZIP"] },
];

export function ArchitectureDiagram({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 540 196"
      className={className}
      role="img"
      aria-labelledby="arch-title arch-desc"
      preserveAspectRatio="xMidYMid meet"
    >
      <title id="arch-title">Request to artefact pipeline</title>
      <desc id="arch-desc">
        Input flows from web and mobile surfaces through authenticated, validated application routes into the
        deterministic domain layer, which emits Markdown, OpenAPI, CSV, and ZIP artefacts.
      </desc>

      {COLUMNS.map((col) => (
        <g key={col.label}>
          <text x={col.x} y={14} className="fill-[color:var(--text-subtle)] text-[8px] font-semibold uppercase tracking-wider">
            {col.label}
          </text>
          {col.items.map((item, i) => (
            <g key={item}>
              <rect
                x={col.x}
                y={24 + i * 40}
                width={126}
                height={30}
                rx={6}
                className="fill-[color:var(--surface-raised)] stroke-[color:var(--border-strong)]"
                strokeWidth={1}
              />
              <text x={col.x + 63} y={24 + i * 40 + 19} textAnchor="middle" className="fill-[color:var(--text)] text-[9.5px] font-medium">
                {item}
              </text>
            </g>
          ))}
          {col.x < 432 ? (
            <path
              d={`M ${col.x + 128} 39 L ${col.x + 138} 39`}
              className="stroke-[color:var(--color-amber-500)]"
              strokeWidth={1.5}
              markerEnd="url(#arrow)"
            />
          ) : null}
        </g>
      ))}

      <defs>
        <marker id="arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto">
          <path d="M0 0 L8 4 L0 8 z" className="fill-[color:var(--color-amber-500)]" />
        </marker>
      </defs>

      <rect x={12} y={152} width={516} height={30} rx={6} className="fill-[color:var(--surface-sunken)] stroke-[color:var(--border)]" strokeWidth={1} strokeDasharray="4 3" />
      <text x={270} y={171} textAnchor="middle" className="fill-[color:var(--text-muted)] text-[9px]">
        Security applied at every boundary: strict CSP · server-side authorisation · schema validation · rate limits
      </text>
    </svg>
  );
}
