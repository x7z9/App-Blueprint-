import type { Metadata } from "next";
import { KeyRound, Lock, Radar, ScrollText, ServerCog, ShieldCheck } from "lucide-react";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Security model",
  description: "How Blueprint AI itself is built: capability links, strict CSP, schema validation, rate limits, and no accounts to compromise.",
};

const CONTROLS = [
  { icon: KeyRound, title: "No passwords, nothing to breach", body: "There is no user account system. Share links are 164-bit capability tokens generated with a CSPRNG; owning the link grants read access, so links are excluded from search indexing." },
  { icon: ShieldCheck, title: "Nonce-based Content-Security-Policy", body: "Every response gets a per-request nonce. Scripts are 'self' + nonce with strict-dynamic; there is no 'unsafe-inline' for scripts, and object-src is disabled entirely." },
  { icon: Lock, title: "Server-side validation only", body: "The client never decides anything. Every request is re-validated against a closed schema, origin-checked, size-capped, and rate-limited before generation." },
  { icon: ServerCog, title: "Parameterised persistence", body: "SQLite access uses prepared statements with bound parameters only. Payloads are serialised through a depth-limited, prototype-safe encoder and checksummed on read." },
  { icon: Radar, title: "Rate limits that fail closed", body: "Token buckets per route class. Forwarded headers are ignored unless a trusted proxy is explicitly configured, so limits cannot be bypassed by header spoofing." },
  { icon: ScrollText, title: "Honest error handling", body: "Errors carry a correlation id, never a stack trace or SQL fragment. 5xx responses are logged server-side with the same id for support." },
];

export default function SecurityPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-amber-600 dark:text-amber-300">Security model</p>
      <h1 className="mt-2 max-w-3xl text-3xl font-semibold tracking-tight sm:text-4xl">
        A tool that generates security plans should survive its own checklist.
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[color:var(--text-muted)]">
        These are the controls implemented in this application, not aspirational recommendations. Where a guarantee has a
        boundary, the boundary is stated.
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {CONTROLS.map((control) => (
          <Card key={control.title} className="flex gap-3">
            <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-md border border-[color:var(--border)] bg-[color:var(--surface-sunken)] text-amber-600 dark:text-amber-300">
              <control.icon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold">{control.title}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-[color:var(--text-muted)]">{control.body}</p>
            </div>
          </Card>
        ))}
      </div>

      <section className="mt-12" aria-labelledby="data-handling">
        <h2 id="data-handling" className="text-xl font-semibold tracking-tight">Data handling</h2>
        <div className="mt-4 overflow-hidden rounded-lg border border-[color:var(--border)]">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-[color:var(--surface-sunken)]">
              <tr>
                <th scope="col" className="px-4 py-2 font-semibold">Data</th>
                <th scope="col" className="px-4 py-2 font-semibold">Where it lives</th>
                <th scope="col" className="px-4 py-2 font-semibold">Retention</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--border)]">
              <tr>
                <td className="px-4 py-2 font-medium">Wizard draft</td>
                <td className="px-4 py-2 text-[color:var(--text-muted)]">Your browser&apos;s local storage only</td>
                <td className="px-4 py-2 text-[color:var(--text-muted)]">Until you generate or clear it</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium">Generated blueprint</td>
                <td className="px-4 py-2 text-[color:var(--text-muted)]">Server SQLite file, or memory if the file is unavailable</td>
                <td className="px-4 py-2 text-[color:var(--text-muted)]">Until manually removed by the operator</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium">Request logs</td>
                <td className="px-4 py-2 text-[color:var(--text-muted)]">Platform logs, correlation ids and route only</td>
                <td className="px-4 py-2 text-[color:var(--text-muted)]">Provider default (typically 7-30 days)</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-medium">AI enrichment</td>
                <td className="px-4 py-2 text-[color:var(--text-muted)]">Disabled unless an operator configures a provider</td>
                <td className="px-4 py-2 text-[color:var(--text-muted)]">Not applicable by default</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-12" aria-labelledby="boundaries">
        <h2 id="boundaries" className="text-xl font-semibold tracking-tight">Boundaries you should know</h2>
        <ul className="mt-4 space-y-2 text-[13px] text-[color:var(--text-muted)]">
          <li className="flex gap-2"><span aria-hidden="true">·</span>Share links are unlisted but not access-controlled. Anyone with the link can read the blueprint. Treat them as secrets.</li>
          <li className="flex gap-2"><span aria-hidden="true">·</span>The generated package is a plan. It does not certify that your product is secure or compliant.</li>
          <li className="flex gap-2"><span aria-hidden="true">·</span>Rate limiting is in-process. Behind multiple instances it must be backed by a shared store; the interface is designed for that swap.</li>
          <li className="flex gap-2"><span aria-hidden="true">·</span>This deployment is not a substitute for an independent penetration test of your own product.</li>
        </ul>
      </section>
    </div>
  );
}
