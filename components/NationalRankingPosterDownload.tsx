"use client";

import { useEffect, useId, useRef, useState } from "react";
import { downloadNationalPoster } from "@/lib/download-national-poster";
import { t, type Lang } from "@/lib/i18n";
import type { NationalPosterFormat } from "@/lib/national-constants";

const FORMATS = [
  { value: "full", label: "national.poster.full" },
  { value: "top10", label: "national.poster.topTen" },
] as const;

export function NationalRankingPosterDownload({ lang }: { lang: Lang }) {
  const menuId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    function closeWhenOutside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", closeWhenOutside);
    return () => document.removeEventListener("pointerdown", closeWhenOutside);
  }, [open]);

  async function onDownload(format: NationalPosterFormat) {
    setError(null);
    setBusy(true);
    const result = await downloadNationalPoster(lang, format);
    setBusy(false);
    if (result.ok) {
      setOpen(false);
      trigger.current?.focus();
      return;
    }
    setError(result.message);
  }

  return (
    <div
      ref={root}
      className="relative"
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !open) return;
        setOpen(false);
        trigger.current?.focus();
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((wasOpen) => !wasOpen)}
        className="inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-border-subtle bg-civic-white px-3 py-2 text-sm font-semibold text-nairobi-deep hover:bg-black/5 dark:border-white/15 dark:bg-nairobi-deep dark:text-warm-sand dark:hover:bg-white/5 sm:w-auto"
      >
        {t(lang, "national.poster.trigger")}
        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.75}>
          <path d="m5 8 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div id={menuId} hidden={!open} className="absolute inset-x-0 top-[calc(100%+0.25rem)] z-20 rounded-lg border border-border-subtle bg-civic-white p-1 shadow-lg dark:border-white/15 dark:bg-nairobi-deep sm:left-auto sm:w-64">
        {FORMATS.map((format) => (
          <button
            key={format.value}
            type="button"
            disabled={busy}
            onClick={() => void onDownload(format.value)}
            className="min-h-11 w-full rounded-md px-3 py-2 text-start text-sm font-medium text-nairobi-deep hover:bg-surface-muted disabled:opacity-60 dark:text-warm-sand dark:hover:bg-white/10"
          >
            {t(lang, format.label)}
          </button>
        ))}
      </div>
      {busy && <p className="mt-1 text-xs text-text-secondary" role="status">{t(lang, "national.poster.preparing")}</p>}
      {error && <p className="mt-1 text-xs text-red-700 dark:text-red-300" role="alert">{error}</p>}
    </div>
  );
}
