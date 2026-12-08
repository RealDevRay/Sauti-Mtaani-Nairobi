"use client";

import { useLang } from "@/lib/use-lang";
import { t } from "@/lib/i18n";

/** Single action — downloads the rankings story poster (fixed leader count). */
export function NationalPosterDownloadButton({
  busy,
  error,
  onClick,
  className,
  variant = "toolbar",
}: {
  busy: boolean;
  error: string | null;
  onClick: () => void;
  className?: string;
  variant?: "toolbar" | "menu";
}) {
  const [lang] = useLang();
  const label = busy ? "…" : t(lang, "national.poster.trigger");

  if (variant === "menu") {
    return (
      <>
        <button
          type="button"
          role="menuitem"
          disabled={busy}
          className="flex w-full items-center gap-2 rounded-md px-3 py-2.5 text-left text-sm font-medium text-nairobi-deep hover:bg-black/5 disabled:opacity-60 dark:text-warm-sand dark:hover:bg-white/10"
          onClick={onClick}
        >
          {label}
        </button>
        {error ? (
          <p className="px-3 pb-1 text-xs text-red-700 dark:text-red-300" role="alert">
            {error}
          </p>
        ) : null}
      </>
    );
  }

  return (
    <div className={className}>
      <button
        type="button"
        disabled={busy}
        onClick={onClick}
        className="inline-flex min-h-[40px] items-center justify-center rounded-lg border border-border-subtle bg-civic-white px-3 py-2 text-sm font-semibold text-nairobi-deep hover:bg-black/[0.03] disabled:opacity-60 dark:border-white/15 dark:bg-nairobi-deep dark:text-warm-sand dark:hover:bg-white/5"
      >
        {label}
      </button>
      {error ? (
        <p className="mt-1 text-xs text-red-700 dark:text-red-300" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}