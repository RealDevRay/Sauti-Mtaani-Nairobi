"use client";

import { useLang } from "@/lib/use-lang";
import type { Lang } from "@/lib/i18n";
import { NATIONAL_RATING_RUBRIC } from "@/lib/national-rating-rubric";

/**
 * Visible rating guide on the national ballot so residents know what Excellent / Good / etc. mean.
 */
export function NationalPerformanceRubric({ defaultOpen = true, initialLang }: {
  defaultOpen?: boolean;
  initialLang?: Lang;
}) {
  const [lang] = useLang(initialLang);
  const block = NATIONAL_RATING_RUBRIC[lang];

  return (
    <details
      open={defaultOpen}
      className="rounded-lg border border-sky-200/80 bg-sky-50/90 dark:border-sky-900/40 dark:bg-sky-950/25"
    >
      <summary className="cursor-pointer select-none px-4 py-3 text-sm font-bold text-nairobi-deep dark:text-warm-sand">
        {block.title}
      </summary>
      <div className="space-y-3 border-t border-sky-200/60 px-4 pb-4 pt-3 dark:border-sky-900/30">
        <p className="text-sm leading-relaxed text-text-primary">{block.lead}</p>
        <dl className="space-y-2.5">
          {block.items.map((item) => (
            <div key={item.key}>
              <dt className="text-sm font-bold text-nairobi-deep dark:text-warm-sand">{item.label}</dt>
              <dd className="mt-0.5 text-sm leading-relaxed text-text-secondary">{item.meaning}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs leading-relaxed text-text-secondary">{block.aiNote}</p>
      </div>
    </details>
  );
}
