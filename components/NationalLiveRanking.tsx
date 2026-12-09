"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { Poll } from "@/lib/polls";
import { pollTitle } from "@/lib/poll-lang";
import type { NationalAggregatePayload, NationalCountyPublicRow } from "@/lib/national-aggregates";
import { formatApprovalPct, orderRankedCounties } from "@/lib/national-approval";
import { RankingStats } from "@/components/rankings/RankingStats";
import { RepresentativePortrait } from "@/components/rankings/RepresentativePortrait";
import { NationalRankingPosterDownload } from "@/components/NationalRankingPosterDownload";
import { t, type Lang } from "@/lib/i18n";
import { formatCountyWithCode } from "@/lib/county-display";

function NationalRankingCard({
  row,
  rankLabel,
  lang,
}: {
  row: NationalCountyPublicRow;
  rankLabel: string;
  lang: Lang;
}) {
  const hasScore = row.substantive > 0 && row.positiveApprovalPct != null;
  const displayPct = hasScore ? formatApprovalPct(row.positiveApprovalPct) : "—";
  const barPct = hasScore ? row.positiveApprovalPct! : 0;
  const approvalLabel = t(lang, "national.rankings.approval");

  return (
    <article className="flex gap-3 rounded-lg border border-border-subtle bg-civic-white p-3 dark:border-white/10 dark:bg-white/5 sm:p-3.5">
      <div className="flex flex-col items-center gap-1">
        <span className="tabular-nums text-xs font-bold text-text-secondary">
          {rankLabel || (hasScore ? "·" : "—")}
        </span>
        <RepresentativePortrait label={row.representativeName} sources={row.portraitSources} />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-bold leading-snug text-nairobi-deep dark:text-warm-sand">
          {row.representativeName}
        </h3>
        <p className="mt-0.5 text-xs font-medium text-text-secondary dark:text-stone-400">
          {formatCountyWithCode(row.countyCode, row.countyName)}
        </p>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-sm bg-surface-muted dark:bg-white/10"
          role="img"
          aria-label={`${row.representativeName}, ${row.countyCode} ${row.countyName}, ${approvalLabel} ${displayPct}`}
        >
          <div
            className="h-full rounded-sm bg-nairobi-deep transition-[width] dark:bg-warm-sand/90"
            style={{ width: `${Math.min(100, Math.max(0, barPct))}%` }}
          />
        </div>
        <p className="mt-1.5 text-xs text-text-secondary">
          {row.substantive > 0
            ? t(lang, "national.rankings.positiveCount", {
                positive: row.excellent + row.good,
                total: row.substantive,
              })
            : t(lang, "national.rankings.awaitingResponses")}
        </p>
        <Link
          href={`/women-representatives/${row.countySlug}`}
          className="mt-1 inline-block text-xs font-semibold underline text-nairobi-deep dark:text-warm-sand"
        >
          {t(lang, "national.rankings.countyProfile")}
        </Link>
      </div>
      <div className="shrink-0 text-right">
        <p className="tabular-nums text-2xl font-bold leading-none text-nairobi-deep dark:text-warm-sand sm:text-[1.65rem]">
          {displayPct}
        </p>
        {row.published ? (
          <p className="mt-1 max-w-28 text-[10px] uppercase tracking-wide text-text-secondary">{approvalLabel}</p>
        ) : null}
      </div>
    </article>
  );
}

export function NationalLiveRanking({
  poll,
  aggregate,
  lang,
  live = false,
  updatedAt = null,
}: {
  poll: Poll;
  aggregate: NationalAggregatePayload;
  lang: Lang;
  live?: boolean;
  updatedAt?: number | null;
}) {
  const [query, setQuery] = useState("");

  const { orderedRows, rankCounts } = useMemo(() => {
    const eligible = orderRankedCounties(aggregate.rows.filter((r) => r.published));
    const ineligible = aggregate.rows
      .filter((r) => !r.published)
      .sort((a, b) => a.countyCode.localeCompare(b.countyCode));
    const counts = new Map<number, number>();
    for (const { rank } of eligible) {
      counts.set(rank, (counts.get(rank) ?? 0) + 1);
    }
    return { orderedRows: [...eligible, ...ineligible], rankCounts: counts };
  }, [aggregate.rows]);

  const needle = query.trim().toLowerCase();
  const rows = needle
    ? orderedRows.filter((r) =>
        r.countyName.toLowerCase().includes(needle) ||
        r.representativeName.toLowerCase().includes(needle)
      )
    : orderedRows;

  const lastUpdatedLabel =
    updatedAt != null
      ? new Intl.DateTimeFormat(lang === "sw" ? "sw-KE" : "en-KE", {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(updatedAt))
      : null;

  return (
    <div lang={lang} className="space-y-4">
      <header className="space-y-2 border-b border-border-subtle pb-4 dark:border-white/10">
        <p className="text-xs font-bold uppercase tracking-wider text-civic-orange">{t(lang, "womenReps.sectionLabel")}</p>
        <h1 className="font-serif text-2xl font-bold leading-tight text-nairobi-deep dark:text-warm-sand sm:text-3xl">
          {pollTitle(poll, lang)}
        </h1>
        <p className="text-sm text-text-secondary">
          {aggregate.acceptedCount.toLocaleString()}{" "}
          {lang === "sw" ? "kura zilizokubaliwa" : "accepted votes"} · {aggregate.assessmentTerm} ·{" "}
          {lang === "sw" ? "Kaunti zote 47" : "All 47 counties"}
          {live ? (
            <span className="ml-2 inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
              {t(lang, "national.rankings.live")}
            </span>
          ) : null}
        </p>
      </header>
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
        {t(lang, "national.rankings.disclaimer")}
      </p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          className="input w-full sm:max-w-md"
          placeholder={t(lang, "national.rankings.search")}
          aria-label={t(lang, "national.rankings.search")}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <NationalRankingPosterDownload />
      </div>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-sm">
        <p className="text-text-secondary">{t(lang, "national.rankings.order")}</p>
        <Link
          href="/women-representatives/about#ranking-methodology"
          className="font-semibold text-nairobi-deep underline dark:text-warm-sand"
        >
          {t(lang, "national.rankings.methodologyLink")}
        </Link>
      </div>
      <ol className="grid list-none gap-3 sm:grid-cols-2">
        {rows.map((row) => {
          let rankLabel = "";
          if (row.rank != null) {
            rankLabel = (rankCounts.get(row.rank) ?? 0) > 1
              ? t(lang, "national.rankings.tiedRank", { rank: row.rank })
              : `#${row.rank}`;
          }
          return (
            <li key={row.countyCode}>
              <NationalRankingCard row={row} rankLabel={rankLabel} lang={lang} />
            </li>
          );
        })}
      </ol>
      <RankingStats
        lang={lang}
        variant="national"
        acceptedCount={aggregate.acceptedCount}
        constituencyCount={aggregate.participatingCounties}
        wardCount={aggregate.eligiblePublishedCounties}
        lastUpdatedLabel={lastUpdatedLabel}
      />
    </div>
  );
}
