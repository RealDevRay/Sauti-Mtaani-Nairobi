"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useLang } from "@/lib/use-lang";
import { t } from "@/lib/i18n";

/** API `top` query values; posterListedCount maps 10 → 8 rows on the PNG. */
export const POSTER_TOP_OPTIONS = [10, 20] as const;
export type PosterTopParam = (typeof POSTER_TOP_OPTIONS)[number];

type BaseProps = {
  busy: number | null;
  error: string | null;
  onPick: (top: PosterTopParam) => void;
  className?: string;
};

function optionLabel(lang: "en" | "sw", top: PosterTopParam): string {
  return top === 10 ? t(lang, "national.poster.optionCard") : t(lang, "national.poster.optionTwenty");
}

/** One trigger; opens a small panel to pick 8-leader card vs Top 20 list. */
export function NationalPosterFormatPicker({ busy, error, onPick, className }: BaseProps) {
  const [lang] = useLang();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={`relative ${className ?? ""}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={listId}
        disabled={busy !== null}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-border-subtle bg-civic-white px-3 py-2 text-sm font-semibold text-nairobi-deep hover:bg-black/[0.03] disabled:opacity-60 dark:border-white/15 dark:bg-nairobi-deep dark:text-warm-sand dark:hover:bg-white/5"
      >
        {busy !== null ? "…" : t(lang, "national.poster.trigger")}
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4 opacity-70">
          <path
            fillRule="evenodd"
            d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
            clipRule="evenodd"
          />
        </svg>
      </button>
      {open ? (
        <div
          id={listId}
          role="listbox"
          aria-label={t(lang, "national.poster.choose")}
          className="absolute right-0 top-[calc(100%+6px)] z-[80] w-[min(100vw-2rem,16rem)] rounded-lg border border-border-subtle bg-civic-white py-1 shadow-lg dark:border-white/15 dark:bg-nairobi-deep"
        >
          <p className="px-3 py-1.5 text-[11px] leading-snug text-text-secondary">{t(lang, "national.poster.hint")}</p>
          {POSTER_TOP_OPTIONS.map((top) => (
            <button
              key={top}
              type="button"
              role="option"
              disabled={busy !== null}
              className="flex w-full flex-col items-start gap-0.5 px-3 py-2.5 text-left text-sm font-medium text-nairobi-deep hover:bg-black/5 disabled:opacity-60 dark:text-warm-sand dark:hover:bg-white/10"
              onClick={() => {
                setOpen(false);
                onPick(top);
              }}
            >
              {optionLabel(lang, top)}
            </button>
          ))}
        </div>
      ) : null}
      {error ? (
        <p className="mt-1 text-xs text-red-700 dark:text-red-300" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

const shareMenuItem =
  "flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm font-medium text-nairobi-deep hover:bg-black/5 dark:text-warm-sand dark:hover:bg-white/10";

/** Poster block inside the header Share dropdown (one row → expand choices). */
export function NationalPosterFormatPickerMenu({
  busy,
  error,
  onPick,
  menuOpen = true,
}: {
  busy: number | null;
  error: string | null;
  onPick: (top: PosterTopParam) => void;
  /** When the parent Share menu closes, collapse the poster sub-step. */
  menuOpen?: boolean;
}) {
  const [lang] = useLang();
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!menuOpen) setExpanded(false);
  }, [menuOpen]);

  return (
    <>
      {!expanded ? (
        <button
          type="button"
          role="menuitem"
          className={shareMenuItem}
          onClick={() => setExpanded(true)}
        >
          <span className="flex-1">{t(lang, "national.poster.trigger")}</span>
          <span aria-hidden className="text-text-secondary">
            ›
          </span>
        </button>
      ) : (
        <>
          <button
            type="button"
            role="menuitem"
            className={`${shareMenuItem} text-text-secondary`}
            onClick={() => setExpanded(false)}
          >
            ← {t(lang, "national.poster.choose")}
          </button>
          <p className="px-3 py-1 text-[11px] leading-snug text-text-secondary">{t(lang, "national.poster.hint")}</p>
          {POSTER_TOP_OPTIONS.map((top) => (
            <button
              key={top}
              type="button"
              role="menuitem"
              disabled={busy !== null}
              className={`${shareMenuItem} flex-col items-start disabled:opacity-60`}
              onClick={() => onPick(top)}
            >
              {busy === top ? "…" : optionLabel(lang, top)}
            </button>
          ))}
          {error ? (
            <p className="px-3 pb-1 text-xs text-red-700 dark:text-red-300" role="alert">
              {error}
            </p>
          ) : null}
        </>
      )}
    </>
  );
}