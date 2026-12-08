"use client";

import { useLang } from "@/lib/use-lang";
import { t } from "@/lib/i18n";

const OPTIONS = [10, 20] as const;

export function NationalRankingPosterDownload() {
  const [lang] = useLang();

  return (
    <div className="w-full rounded-lg border border-border-subtle bg-surface-muted/40 p-3 dark:border-white/10 dark:bg-white/5 sm:w-auto sm:min-w-[220px]">
      <p className="text-sm font-bold text-nairobi-deep dark:text-warm-sand">{t(lang, "national.poster.title")}</p>
      <p className="mt-0.5 text-xs text-text-secondary">{t(lang, "national.poster.hint")}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {OPTIONS.map((n) => (
          <a
            key={n}
            href={`/api/national/poster?top=${n}`}
            download={`sauti-women-reps-top-${n}.png`}
            className="btn-primary inline-flex min-h-[44px] flex-1 justify-center px-4 text-sm sm:flex-initial"
          >
            {t(lang, "national.poster.topN", { n })}
          </a>
        ))}
      </div>
    </div>
  );
}