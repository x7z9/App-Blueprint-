import type { Metadata } from "next";
import Link from "next/link";
import { listRecentBlueprints } from "@/lib/server/db";
import { getCategory } from "@/lib/domain/categories";
import { formatDateTime } from "@/lib/ui/format";
import { RiskBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/card";
import type { RiskTier } from "@/lib/domain/types";


export const metadata: Metadata = {
  title: "Recent blueprints",
  description: "Recently generated engineering packages.",
};

/**
 * Reads recent rows from SQLite, so it must never be cached. The static build
 * uses `page.static.tsx` instead; see scripts/prepare-static.mjs.
 */
export const dynamic = "force-dynamic";

export default function RecentPage() {
  const items = listRecentBlueprints(24);

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-amber-600 dark:text-amber-300">Recent</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">Generated packages</h1>
          <p className="mt-2 max-w-xl text-sm text-[color:var(--text-muted)]">
            Metadata only. Document contents stay behind the share link, which is a capability token rather than a
            guessable id.
          </p>
        </div>
        <Button href="/wizard" variant="accent" size="sm">New blueprint</Button>
      </div>

      <div className="mt-8">
        {items.length === 0 ? (
          <EmptyState
            title="No blueprints yet"
            description="Generate the first one and it will appear here with its risk tier and category."
            action={<Button href="/wizard" size="sm">Build a blueprint</Button>}
          />
        ) : (
          <ul className="divide-y divide-[color:var(--border)] overflow-hidden rounded-lg border border-[color:var(--border)] bg-[color:var(--surface-raised)]">
            {items.map((item) => {
              const category = getCategory(item.categoryId);
              return (
                <li key={item.shareId}>
                  <Link href={`/blueprint/${item.shareId}`} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-[color:var(--surface-sunken)]">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{item.productName}</p>
                      <p className="text-[11.5px] text-[color:var(--text-subtle)]">
                        {category?.name ?? item.categoryId} · {formatDateTime(item.createdAt)}
                      </p>
                    </div>
                    <RiskBadge tier={item.riskTier as RiskTier} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
