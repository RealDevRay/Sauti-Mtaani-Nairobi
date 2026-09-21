/**
 * Skeleton placeholder for lazily-loaded charts. Pure CSS shapes — no images, no
 * JS — so the results layout does not jump when Recharts mounts (lower CLS) and
 * the placeholder costs nothing on a slow connection.
 */
export function ChartSkeleton({ label }: { label: string }) {
  const widths = ["92%", "78%", "64%", "50%", "38%", "26%"];
  return (
    <section className="card" aria-busy="true" aria-label={label}>
      <div className="h-4 w-2/3 animate-pulse rounded bg-warm-sand" />
      <div className="mt-4 space-y-3">
        {widths.map((w, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="h-3 w-24 animate-pulse rounded bg-warm-sand" />
            <div className="h-4 flex-1 animate-pulse rounded bg-warm-sand" style={{ maxWidth: w }} />
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted-stone">{label}</p>
    </section>
  );
}
