import Link from "next/link";
import { cookies } from "next/headers";
import { womenRepEntries, portraitSourcesForRep, womenRepProfilePath } from "@/lib/women-reps-directory";
import { RepresentativePortrait } from "@/components/rankings/RepresentativePortrait";
import { resolveLang, LANG_COOKIE } from "@/lib/lang-cookie";
import { t } from "@/lib/i18n";
import { formatCountyWithCode } from "@/lib/county-display";

export default function WomenRepresentativesHubPage() {
  const lang = resolveLang(cookies().get(LANG_COOKIE)?.value);
  const entries = womenRepEntries();
  return (
    <div className="space-y-6">
      <section className="border-b border-border-subtle pb-4 dark:border-white/10">
        <p className="max-w-2xl text-sm leading-relaxed text-text-primary">{t(lang, "womenReps.hubIntro")}</p>
        <p className="mt-3 text-sm">
          <Link href="/women-representatives/about" className="font-semibold underline text-nairobi-deep dark:text-warm-sand">
            {t(lang, "womenReps.aboutLink")}
          </Link>
        </p>
      </section>

      <section>
        <h2 className="font-serif text-lg font-bold text-nairobi-deep dark:text-warm-sand">
          {t(lang, "womenReps.directoryTitle")}
        </h2>
        <p className="mt-1 text-xs text-text-secondary">
          {t(lang, "womenReps.directoryNote")}{" "}
          <a href="https://www.kewopa.org/women-representatives/" className="underline" rel="noopener noreferrer">
            KEWOPA
          </a>
          .
        </p>
        <ul className="mt-4 grid list-none gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((e) => (
            <li key={e.code}>
              <Link
                href={womenRepProfilePath(e.slug)}
                className="flex gap-3 rounded-lg border border-border-subtle p-3 transition hover:border-nairobi-deep/30 dark:border-white/10"
              >
                <RepresentativePortrait label={e.displayName} sources={portraitSourcesForRep(e)} />
                <div className="min-w-0">
                  <p className="font-bold text-nairobi-deep dark:text-warm-sand">{e.displayName}</p>
                  <p className="text-xs text-text-secondary">{formatCountyWithCode(e.code, e.county)}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
