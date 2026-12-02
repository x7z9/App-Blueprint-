import type { Metadata } from "next";
import { StaticBlueprintPage } from "@/components/static-blueprint-page";

/**
 * Static-build template of the blueprint viewer (GitHub Pages).
 *
 * There is no database and no share id to resolve, so every path renders the
 * same shell and the blueprint is read from sessionStorage by the client
 * component after hydration. The `[shareId]` placeholder in
 * `generateStaticParams` exists only to give the exporter a path to write.
 *
 * `scripts/prepare-static.mjs` copies this file to `page.tsx` for a static
 * build and removes it afterwards; the server build keeps `page.server.tsx`.
 */
export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Your blueprint",
  robots: { index: false, follow: false, nocache: true },
};

export function generateStaticParams(): { shareId: string }[] {
  return [{ shareId: "generate" }];
}

export default function BlueprintPage() {
  return <StaticBlueprintPage />;
}
