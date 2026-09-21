/**
 * CSS-only activity indicator. Paired with a text label so the signal is never
 * colour/motion-only, and it freezes (rather than disappearing) under
 * `prefers-reduced-motion` via the global reduced-motion rule.
 */
export function Spinner({ label, className = "" }: { label: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span
        aria-hidden="true"
        className="h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
      />
      <span>{label}</span>
    </span>
  );
}
