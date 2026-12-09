"use client";

import Link from "next/link";
import { NationalPerformanceRubric } from "@/components/NationalPerformanceRubric";
import { t, type Lang } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

export function NationalPollAbout({ initialLang, threshold }: { initialLang: Lang; threshold: number }) {
  const [lang] = useLang(initialLang);

  return (
    <div lang={lang} className="max-w-2xl space-y-4">
      <header className="space-y-1 border-b border-border-subtle pb-4 dark:border-white/10">
        <p className="text-xs font-bold uppercase tracking-wider text-civic-orange">{t(lang, "womenReps.sectionLabel")}</p>
        <h1 className="font-serif text-2xl font-bold text-nairobi-deep dark:text-warm-sand sm:text-3xl">
          {t(lang, "national.methodology.title")}
        </h1>
      </header>
      <p className="text-sm leading-relaxed text-text-primary">{t(lang, "national.methodology.intro")}</p>

      <section id="ranking-methodology" className="card scroll-mt-24 space-y-2 text-sm">
        <h2 className="font-bold text-nairobi-deep dark:text-warm-sand">{t(lang, "womenReps.aboutLink")}</h2>
        <p>{t(lang, "national.methodology.tallies")}</p>
        <p className="font-semibold">{t(lang, "national.rankings.formula")}</p>
        <p>{t(lang, "national.methodology.ratingGroups")}</p>
        <p>{t(lang, "national.methodology.example")}</p>
        <p>{t(lang, "national.rankings.order")}</p>
        <p>{t(lang, "national.methodology.threshold", { threshold })}</p>
      </section>

      <section className="card space-y-2 text-sm">
        <h2 className="font-bold text-nairobi-deep dark:text-warm-sand">{t(lang, "national.methodology.scopeTitle")}</h2>
        <p>{t(lang, "national.methodology.scopeIntro")}</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>{t(lang, "national.methodology.parliament")}</li>
          <li>{t(lang, "national.methodology.projects")}</li>
          <li>{t(lang, "national.methodology.impact")}</li>
        </ul>
      </section>

      <NationalPerformanceRubric initialLang={initialLang} />

      <section className="card space-y-2 text-sm">
        <h2 className="font-bold text-nairobi-deep dark:text-warm-sand">{t(lang, "national.methodology.sourcesTitle")}</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>{t(lang, "national.methodology.profiles")}</li>
          <li>{t(lang, "national.methodology.aiHelp")}</li>
          <li>{t(lang, "national.methodology.otherPolls")}</li>
        </ul>
      </section>

      <section className="card space-y-2 text-sm text-text-secondary">
        <h2 className="font-bold text-text-primary">{t(lang, "national.methodology.limitsTitle")}</h2>
        <p>{t(lang, "national.methodology.limits")}</p>
      </section>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link href="/women-representatives/poll" className="btn-primary">{t(lang, "womenReps.nav.vote")}</Link>
        <Link href="/women-representatives/results" className="btn-secondary">{t(lang, "womenReps.nav.rankings")}</Link>
      </div>
    </div>
  );
}
