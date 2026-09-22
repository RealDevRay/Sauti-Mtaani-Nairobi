"use client";
import { methodologyText } from "@/lib/consent";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

export function MethodologyBlock() {
  const [lang] = useLang();
  return (
    <section className="card" aria-labelledby="methodology">
      <h2 id="methodology" className="font-bold text-nairobi-deep dark:text-warm-sand">
        {t(lang, "methodology.heading")}
      </h2>
      <div className="mt-2 space-y-2 text-sm leading-relaxed">
        <p>
          <strong>{t(lang, "methodology.eligibilityHeading")}</strong> {t(lang, "methodology.eligibilityBody")}
        </p>
        <p>
          <strong>{t(lang, "methodology.participationHeading")}</strong> {t(lang, "methodology.participationBody")}
        </p>
        <p>
          <strong>{t(lang, "methodology.duplicateHeading")}</strong>{" "}
          {t(lang, "methodology.duplicateBody")}
        </p>
        <p>
          <strong>{t(lang, "methodology.privacyHeading")}</strong> {t(lang, "methodology.privacyBody")}
        </p>
        <blockquote className="rounded-lg bg-warm-sand p-3 font-semibold dark:bg-white/10">
          {methodologyText(lang)}
        </blockquote>
      </div>
    </section>
  );
}
