/**
 * Inline, text-only brand mark ("sauti" = voice, so a soundwave motif).
 * Inline SVG costs zero image requests and keeps the no-photographs constraint
 * from DECISIONS.md #5 intact. Decorative only — the wordmark text carries the
 * meaning for screen readers.
 */
export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 48 48"
      width="44"
      height="44"
      className={className}
    >
      <rect x="1" y="1" width="46" height="46" rx="10" fill="none" stroke="#F97316" strokeWidth="2" />
      <g stroke="#EA580C" strokeWidth="4" strokeLinecap="round">
        <path d="M12 19v10" />
        <path d="M20 13v22" />
        <path d="M28 17v14" />
        <path d="M36 21v6" />
      </g>
      <circle cx="36" cy="9" r="3" fill="#F28C28" />
    </svg>
  );
}
