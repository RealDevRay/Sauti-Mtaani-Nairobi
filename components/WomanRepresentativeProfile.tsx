"use client";

import Link from "next/link";
import { CandidateThumb } from "@/components/CandidateThumb";
import { formatCountyWithCode } from "@/lib/county-display";
import { t, type Lang } from "@/lib/i18n";
import type { NationalCountyPublicRow } from "@/lib/national-aggregates";
import { formatApprovalPct } from "@/lib/national-approval";
import { NATIONAL_ASSESSMENT_TERM } from "@/lib/national-constants";
import { useLang } from "@/lib/use-lang";
import { portraitSourcesForRep, womenRepParliamentUrl, type WomenRepEntry } from "@/lib/women-reps-directory";

export function WomanRepresentativeProfile({ entry, result, initialLang }: {
  entry: WomenRepEntry;
  result?: NationalCountyPublicRow;
  initialLang: Lang;
}) {
  const [lang] = useLang(initialLang);

  return (
    <div lang={lang} className="max-w-4xl space-y-5">
      <header className="overflow-hidden rounded-xl border border-border-subtle bg-civic-white dark:border-white/10 dark:bg-nairobi-deep">
        <div className="h-1.5 bg-civic-orange" />
        <div className="flex flex-wrap items-center gap-5 p-5 sm:gap-7 sm:p-8">
          <CandidateThumb label={entry.displayName} sources={portraitSourcesForRep(entry)} size="custom" shape="portrait" width={120} height={152} />
          <div className="min-w-0 flex-1 basis-60 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-civic-orange">
              {formatCountyWithCode(entry.code, entry.county)}
            </p>
            <h1 className="font-serif text-3xl font-bold leading-tight text-nairobi-deep dark:text-warm-sand sm:text-4xl">{entry.displayName}</h1>
            {entry.fullName !== entry.displayName && <p className="text-sm text-text-secondary">{entry.fullName}</p>}
            <p className="text-sm text-text-secondary">
              {t(lang, "womenReps.profile.role")} · {NATIONAL_ASSESSMENT_TERM}
            </p>
            <a href={womenRepParliamentUrl(entry)} className="inline-flex min-h-10 items-center font-semibold text-nairobi-deep underline underline-offset-4 dark:text-warm-sand">
              {t(lang, "womenReps.profile.parliament")}
            </a>
          </div>
        </div>
      </header>

      <section className="card space-y-4">
        <h2 className="font-serif text-xl font-bold text-nairobi-deep dark:text-warm-sand">
          {t(lang, "womenReps.profile.results", { county: entry.county })}
        </h2>
        {result?.published && result.rank != null && result.positiveApprovalPct != null ? (
          <dl className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg bg-surface-muted p-4 dark:bg-white/5">
              <dt className="text-sm text-text-secondary">{t(lang, "national.rankings.approval")}</dt>
              <dd className="mt-1 text-3xl font-bold tabular-nums">{formatApprovalPct(result.positiveApprovalPct)}</dd>
              <dd className="mt-1 text-sm text-text-secondary">{t(lang, "national.rankings.positiveCount", {
                positive: result.excellent + result.good,
                total: result.substantive,
              })}</dd>
            </div>
            <div className="rounded-lg bg-surface-muted p-4 dark:bg-white/5">
              <dt className="text-sm text-text-secondary">{t(lang, "womenReps.profile.rank")}</dt>
              <dd className="mt-1 text-3xl font-bold tabular-nums">#{result.rank}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-text-secondary">
            {t(lang, result ? "womenReps.profile.unranked" : "national.rankings.temporarilyUnavailable")}
          </p>
        )}
        <Link href="/women-representatives/about#ranking-methodology" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
          {t(lang, "national.rankings.methodologyLink")}
        </Link>
      </section>
      <p className="text-xs text-text-secondary">{t(lang, "womenReps.profile.portraitCredit")}</p>
    </div>
  );
}
