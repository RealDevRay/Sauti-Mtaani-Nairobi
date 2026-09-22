"use client";
import { consentNotice, noEffectNotice, methodologyText } from "@/lib/consent";
import { t } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

export default function PrivacyPage() {
  const [lang] = useLang();
  const controller =
    process.env.NEXT_PUBLIC_CONTROLLER_NAME ?? "Office of the Nairobi Woman Representative";
  return (
    <div className="card space-y-4">
      <h1 className="text-2xl font-extrabold text-nairobi-deep dark:text-warm-sand">
        {t(lang, "home.privacyNotice")}
      </h1>
      <p className="text-sm leading-relaxed">{consentNotice(lang)}</p>
      <dl className="space-y-3 text-sm leading-relaxed">
        <div>
          <dt className="font-bold">{t(lang, "privacy.controllerHeading")}</dt>
          <dd>{t(lang, "privacy.controllerBody", { controller })}</dd>
        </div>
        <div>
          <dt className="font-bold">{t(lang, "privacy.collectHeading")}</dt>
          <dd>{t(lang, "privacy.collectBody")}</dd>
        </div>
        <div>
          <dt className="font-bold">{t(lang, "privacy.neverCollectHeading")}</dt>
          <dd>{t(lang, "privacy.neverCollectBody")}</dd>
        </div>
        <div>
          <dt className="font-bold">{t(lang, "privacy.purposeHeading")}</dt>
          <dd>
            {t(lang, "privacy.purposeBody")} {noEffectNotice(lang)}
          </dd>
        </div>
        <div>
          <dt className="font-bold">{t(lang, "privacy.retentionHeading")}</dt>
          <dd>{t(lang, "privacy.retentionBody")}</dd>
        </div>
        <div>
          <dt className="font-bold">{t(lang, "privacy.rightsHeading")}</dt>
          <dd>{t(lang, "privacy.rightsBody")}</dd>
        </div>
        <div>
          <dt className="font-bold">{t(lang, "privacy.resultsHeading")}</dt>
          <dd>
            {methodologyText(lang)} {t(lang, "privacy.resultsBody")}
          </dd>
        </div>
      </dl>
    </div>
  );
}
