"use client";
import { useState } from "react";
import { noEffectNotice, methodologyText } from "@/lib/consent";
import { useLang } from "@/lib/use-lang";

/**
 * Compact participation disclosure fixed above the safe-area inset.
 * Full text is available via an accessible expand control; layout padding
 * on <main> reserves space so content is not covered.
 */
export function ParticipationNotice() {
  const [lang] = useLang();
  const [expanded, setExpanded] = useState(false);
  const short = noEffectNotice(lang);
  const full = methodologyText(lang);

  return (
    <aside
      className="smn-participation-bar border-t border-border-subtle bg-civic-white/95 text-text-primary backdrop-blur-sm dark:border-white/10 dark:bg-charcoal/95 dark:text-warm-sand"
      aria-label={lang === "sw" ? "Taarifa ya ushiriki" : "Participation notice"}
    >
      <div className="content-width flex flex-col gap-2 py-2">
        <div className="flex items-start gap-2 text-xs leading-snug sm:items-center sm:text-sm">
          <p className="min-w-0 flex-1 font-medium">{short}</p>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
            aria-controls="participation-notice-full"
            className="shrink-0 rounded border border-border-subtle px-2 py-1 text-xs font-semibold text-nairobi-deep underline-offset-2 hover:underline dark:border-white/20 dark:text-warm-sand"
          >
            {expanded
              ? lang === "sw"
                ? "Ficha"
                : "Less"
              : lang === "sw"
                ? "Soma zaidi"
                : "Read more"}
          </button>
        </div>
        <p
          id="participation-notice-full"
          hidden={!expanded}
          className="text-xs leading-relaxed text-text-secondary dark:text-stone-300"
        >
          {full}
        </p>
      </div>
    </aside>
  );
}