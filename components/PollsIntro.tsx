"use client";
import { noEffectNotice } from "@/lib/consent";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

export function PollsIntro() {
  const [lang] = useLang();
  return (
    <div>
      <h1 className="text-2xl font-extrabold text-nairobi-deep dark:text-warm-sand">
        {t(lang, "polls.heading")}
      </h1>
      <p className="mt-2 text-sm leading-relaxed">{t(lang, "polls.body")}</p>
      <p className="mt-2 rounded-lg bg-white p-3 text-xs font-semibold dark:bg-white/10">
        {noEffectNotice(lang)}
      </p>
    </div>
  );
}
