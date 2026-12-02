import { Button } from "@/components/ui/button";

export default function BlueprintNotFound() {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center px-4 py-24 text-center">
      <h1 className="text-2xl font-semibold tracking-tight">That blueprint link is not valid</h1>
      <p className="mt-2 text-sm text-[color:var(--text-muted)]">
        Share links are long random tokens. If you copied it by hand, check for a missing character — or generate a new
        blueprint in under a minute.
      </p>
      <div className="mt-6 flex gap-2">
        <Button href="/wizard" variant="accent">Build a blueprint</Button>
        <Button href="/blueprints" variant="secondary">Recent blueprints</Button>
      </div>
    </div>
  );
}
