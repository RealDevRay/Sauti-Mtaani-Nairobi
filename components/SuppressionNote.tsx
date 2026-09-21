"use client";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

/**
 * Inline explanation shown next to any small-cell-suppressed value.
 *
 * Previously the only explanation lived on /methodology, so a missing bar looked
 * like a bug. A resident now sees *why* a number is hidden right where it is
 * missing, which also protects the suppression rule from looking arbitrary.
 */
export function SuppressionNote({ className = "" }: { className?: string }) {
  const [lang] = useLang();
  return (
    <p className={`text-xs text-muted-stone ${className}`}>
      <span aria-hidden="true">🔒 </span>
      {t(lang, "results.suppressedNote")}
    </p>
  );
}

/** Short inline marker used inside result lists (kept as a single source of truth). */
export function SuppressedValue() {
  const [lang] = useLang();
  return <span className="text-muted-stone">{t(lang, "results.suppressedInline")}</span>;
}
