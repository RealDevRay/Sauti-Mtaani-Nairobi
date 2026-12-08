"use client";

import { useState } from "react";
import { useLang } from "@/lib/use-lang";
import { downloadNationalPoster } from "@/lib/download-national-poster";
import { t } from "@/lib/i18n";

const OPTIONS = [10, 20] as const;

/** Compact toolbar control — full share + poster options live in the header Share menu. */
export function NationalRankingPosterDownload() {
  const [lang] = useLang();
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function onDownload(n: number) {
    setError(null);
    setBusy(n);
    const result = await downloadNationalPoster(n);
    setBusy(null);
    if (!result.ok) setError(result.message);
  }

  return (
    <div className="text-sm text-text-secondary">
      <span className="font-medium text-nairobi-deep dark:text-warm-sand">{t(lang, "national.poster.title")}</span>
      <span className="mx-2 text-border-subtle" aria-hidden="true">
        ·
      </span>
      {OPTIONS.map((n, i) => (
        <span key={n}>
          {i > 0 ? (
            <span className="mx-1.5 text-border-subtle" aria-hidden="true">
              ·
            </span>
          ) : null}
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => void onDownload(n)}
            className="font-semibold text-nairobi-deep underline underline-offset-2 hover:no-underline disabled:opacity-50 dark:text-warm-sand"
          >
            {busy === n ? "…" : t(lang, "national.poster.topN", { n })}
          </button>
        </span>
      ))}
      {error ? (
        <p className="mt-1 text-xs text-red-700 dark:text-red-300" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}