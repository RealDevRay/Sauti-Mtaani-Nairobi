"use client";
import { t } from "@/lib/i18n";

export function RankingEmptyState({ lang }: { lang: "en" | "sw" }) {
  return (
    <div className="rounded-lg border border-dashed border-border-subtle bg-surface-muted/50 p-4 text-sm dark:border-white/15 dark:bg-white/5">
      <p className="font-semibold text-nairobi-deep dark:text-warm-sand">{t(lang, "results.beFirst")}</p>
    </div>
  );
}