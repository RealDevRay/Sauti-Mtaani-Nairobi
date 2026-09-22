"use client";
import { LANGS, t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

/**
 * Bilingual toggle for the highest-traffic screens. Preference is stored in
 * localStorage (never sent to the server, never linked to a voter id).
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
  return (
    <div
      role="group"
      aria-label={t(lang, "common.language")}
      className={`flex flex-wrap items-center gap-2 ${className}`}
    >
      <span className={`text-xs font-semibold ${inverted ? "text-warm-sand" : "text-muted-stone"}`}>
        {t(lang, "common.language")}:
      </span>
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          onClick={() => setLang(l.code)}
          aria-pressed={lang === l.code}
          aria-label={l.ariaLabel}
          className={`min-h-[40px] rounded-full border px-3 text-xs font-semibold transition-colors ${
            lang === l.code
              ? inverted
                ? "border-white bg-white text-nairobi-deep"
                : "border-civic-green bg-civic-green text-white"
              : inverted
                ? "border-white/40 text-warm-sand hover:bg-white/10"
                : "border-stone-300 text-charcoal dark:text-warm-sand"
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
