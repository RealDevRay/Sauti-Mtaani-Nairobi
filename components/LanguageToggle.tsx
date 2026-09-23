"use client";
import { LANGS, t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

/**
 * Bilingual segmented control for the highest-traffic screens. Preference is
 * stored in localStorage (never sent to the server, never linked to a voter
 * id). A sliding active-state thumb replaces the earlier two-pill-buttons
 * treatment; `prefers-reduced-motion` is handled globally in globals.css.
 *
 * `variant="inverted"` is for placement on a dark, colour-filled surface (the
 * site header); the default variant suits light card/form backgrounds.
 */
export function LanguageToggle({
  className = "",
  variant = "default",
}: {
  className?: string;
  variant?: "default" | "inverted";
}) {
  const [lang, setLang] = useLang();
  const inverted = variant === "inverted";
  const activeIndex = LANGS.findIndex((l) => l.code === lang);

  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <span
        className={`hidden text-[11px] font-semibold uppercase tracking-wider sm:inline ${
          inverted ? "text-warm-sand/70" : "text-muted-stone"
        }`}
      >
        {t(lang, "common.language")}
      </span>
      <div
        role="group"
        aria-label={t(lang, "common.language")}
        className={`relative flex rounded-full p-1 ${
          inverted ? "bg-white/10" : "bg-stone-200/70 dark:bg-white/10"
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute inset-y-1 w-[calc(50%-0.25rem)] rounded-full shadow-sm transition-[left] duration-200 ease-out ${
            inverted ? "bg-white" : "bg-civic-orange"
          }`}
          style={{ left: activeIndex === 1 ? "50%" : "0.25rem" }}
        />
        {LANGS.map((l) => {
          const isActive = lang === l.code;
          return (
            <button
              key={l.code}
              type="button"
              onClick={() => setLang(l.code)}
              aria-pressed={isActive}
              aria-label={l.ariaLabel}
              className={`relative z-10 min-h-[40px] flex-1 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors ${
                isActive
                  ? inverted
                    ? "text-nairobi-deep"
                    : "text-white"
                  : inverted
                    ? "text-warm-sand hover:text-white"
                    : "text-charcoal hover:text-nairobi-deep dark:text-warm-sand dark:hover:text-white"
              }`}
            >
              {l.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
