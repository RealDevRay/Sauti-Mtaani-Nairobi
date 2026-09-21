"use client";
import { LANGS, t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

/**
 * Bilingual toggle for the highest-traffic screens. Preference is stored in
 * localStorage (never sent to the server, never linked to a voter id).
 */
export function LanguageToggle({ className = "" }: { className?: string }) {
  const [lang, setLang] = useLang();
  return (
    <div
      role="group"
      aria-label={t(lang, "common.language")}
      className={`flex flex-wrap items-center gap-2 ${className}`}
    >
      <span className="text-xs font-semibold text-muted-stone">{t(lang, "common.language")}:</span>
      {LANGS.map((l) => (
        <button
          key={l.code}
          type="button"
          onClick={() => setLang(l.code)}
          aria-pressed={lang === l.code}
          aria-label={l.ariaLabel}
          className={`min-h-[40px] rounded-full border px-3 text-xs font-semibold ${
            lang === l.code
              ? "border-civic-green bg-civic-green text-white"
              : "border-stone-300 text-charcoal dark:text-warm-sand"
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  );
}
