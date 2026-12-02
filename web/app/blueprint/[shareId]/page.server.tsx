import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getBlueprintByShareId } from "@/lib/server/db";
import { isValidShareId } from "@/lib/server/share-id";
import { BlueprintViewer } from "@/components/blueprint-viewer";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ shareId: string }> }): Promise<Metadata> {
  const { shareId } = await params;
  if (!isValidShareId(shareId)) return { title: "Blueprint" };
  const blueprint = getBlueprintByShareId(shareId);
  if (!blueprint) return { title: "Blueprint not found" };
  return {
    title: `${blueprint.intake.productName} — Blueprint`,
    description: blueprint.intake.oneLiner,
    // Capability links must never be indexed: they grant read access.
    robots: { index: false, follow: false, nocache: true },
  };
}

export default async function BlueprintPage({ params }: { params: Promise<{ shareId: string }> }) {
  const { shareId } = await params;
  if (!isValidShareId(shareId)) notFound();

  const blueprint = getBlueprintByShareId(shareId);
  if (!blueprint) notFound();

  return <BlueprintViewer blueprint={blueprint} shareId={shareId} />;
}
