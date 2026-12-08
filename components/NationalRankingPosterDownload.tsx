"use client";

import { useLang } from "@/lib/use-lang";

const OPTIONS = [10, 20] as const;

export function NationalRankingPosterDownload() {
  const [lang] = useLang();
  const isSw = lang === "sw";

  return (
    <div className="w-full rounded-lg border border-border-subtle bg-surface-muted/40 p-3 dark:border-white/10 dark:bg-white/5 sm:w-auto sm:min-w-[220px]">
      <p className="text-sm font-bold text-nairobi-deep dark:text-warm-sand">
        {isSw ? "Pakua bango la matokeo" : "Download rankings poster"}
      </p>
      <p className="mt-0.5 text-xs text-text-secondary">
        {isSw ? "Picha PNG · inafaa WhatsApp na chapisho" : "PNG image · share on WhatsApp or print"}
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {OPTIONS.map((n) => (
          <a
            key={n}
            href={`/api/national/poster?top=${n}`}
            download={`sauti-women-reps-top-${n}.png`}
            className="btn-primary inline-flex min-h-[44px] flex-1 justify-center px-4 text-sm sm:flex-initial"
          >
            {isSw ? `Bora ${n}` : `Top ${n}`}
          </a>
        ))}
      </div>
    </div>
  );
}