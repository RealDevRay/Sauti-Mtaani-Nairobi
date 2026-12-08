"use client";
import { noEffectNotice } from "@/lib/consent";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

export function PollsIntro() {
  const [lang] = useLang();
  return (
    <div>
      <h1 className="font-serif text-2xl font-bold text-nairobi-deep dark:text-warm-sand sm:text-[1.65rem]">
        {t(lang, "polls.heading")}
      </h1>
      <p className="mt-2 text-sm leading-relaxed">{t(lang, "polls.body")}</p>
      <p className="mt-2 text-sm leading-relaxed text-text-secondary">
        {noEffectNotice(lang)}
      </p>
    </div>
  );
}
