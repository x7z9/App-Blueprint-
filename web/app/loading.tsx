export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6" role="status" aria-live="polite">
      <span className="sr-only">Loading</span>
      <div className="animate-pulse space-y-4">
        <div className="h-3 w-24 rounded bg-[color:var(--surface-sunken)]" />
        <div className="h-9 w-2/3 rounded bg-[color:var(--surface-sunken)]" />
        <div className="h-4 w-1/2 rounded bg-[color:var(--surface-sunken)]" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 rounded-lg bg-[color:var(--surface-sunken)]" />
          ))}
        </div>
      </div>
    </div>
  );
}
