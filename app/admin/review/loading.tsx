export default function ReviewLoading() {
  return (
    <div className="space-y-6" aria-label="Loading review queue">
      <div className="h-8 w-56 animate-pulse rounded bg-black/10 dark:bg-white/10" />
      <div className="card animate-pulse space-y-3">
        <div className="h-4 w-full rounded bg-black/10 dark:bg-white/10" />
        <div className="h-4 w-3/4 rounded bg-black/10 dark:bg-white/10" />
        <div className="h-10 w-40 rounded bg-black/10 dark:bg-white/10" />
      </div>
    </div>
  );
}
