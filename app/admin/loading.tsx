export default function AdminLoading() {
  return (
    <div className="space-y-6" aria-label="Loading admin">
      <div className="h-8 w-56 animate-pulse rounded bg-black/10 dark:bg-white/10" />
      <div className="grid gap-4 sm:grid-cols-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card animate-pulse">
            <div className="h-4 w-32 rounded bg-black/10 dark:bg-white/10" />
            <div className="mt-2 h-8 w-20 rounded bg-black/10 dark:bg-white/10" />
          </div>
        ))}
      </div>
    </div>
  );
}
