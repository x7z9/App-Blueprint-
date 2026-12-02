import type { Metadata } from "next";
import { Wizard } from "@/components/wizard/wizard";

export const metadata: Metadata = {
  title: "Build a blueprint",
  description: "Answer eight short steps and generate a complete, validated engineering package.",
};

export default async function WizardPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const { category } = await searchParams;
  return (
    <div className="border-b border-[color:var(--border)]">
      <div className="bg-[color:var(--surface-sunken)]">
        <div className="mx-auto max-w-4xl px-4 py-4 sm:px-6">
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[color:var(--text-subtle)]">Blueprint generator</p>
        </div>
      </div>
      <Wizard initialCategory={category} />
    </div>
  );
}
