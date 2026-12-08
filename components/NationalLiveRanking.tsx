"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useLang } from "@/lib/use-lang";
import type { Poll } from "@/lib/polls";
import type { NationalAggregatePayload, NationalCountyPublicRow } from "@/lib/national-aggregates";
import { formatApprovalPct } from "@/lib/national-approval";
import { RankingStats } from "@/components/rankings/RankingStats";
import { RepresentativePortrait } from "@/components/rankings/RepresentativePortrait";
import { NationalRankingPosterDownload } from "@/components/NationalRankingPosterDownload";
import { NationalShareBar } from "@/components/NationalShareBar";

function NationalRankingCard({
  row,
  voteLabel,
}: {
  row: NationalCountyPublicRow;
  voteLabel: (n: number) => string;
}) {
  const hasScore = row.substantive > 0 && row.positiveApprovalPct != null;
  const displayPct = hasScore ? formatApprovalPct(row.positiveApprovalPct) : "—";
  const barPct = hasScore ? row.positiveApprovalPct! : 0;
  const rankLabel = row.rank != null ? `#${row.rank}` : hasScore ? "·" : "—";

  return (
    <article className="flex gap-3 rounded-lg border border-border-subtle bg-civic-white p-3 dark:border-white/10 dark:bg-white/5 sm:p-3.5">
      <div className="flex flex-col items-center gap-1">
        <span className="tabular-nums text-xs font-bold text-text-secondary" aria-hidden="true">
          {rankLabel}
        </span>
        <RepresentativePortrait label={row.representativeName} sources={row.portraitSources} />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-bold leading-snug text-nairobi-deep dark:text-warm-sand">
          {row.representativeName}
        </h3>
        <p className="mt-0.5 text-xs font-medium text-text-secondary dark:text-stone-400">{row.countyName}</p>
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-sm bg-surface-muted dark:bg-white/10"
          role="img"
          aria-label={`${row.representativeName}, ${row.countyName}: positive approval ${displayPct}`}
        >
          <div
            className="h-full rounded-sm bg-nairobi-deep transition-[width] dark:bg-warm-sand/90"
            style={{ width: `${Math.min(100, Math.max(0, barPct))}%` }}
          />
        </div>
        <p className="mt-1.5 text-xs text-text-secondary">
          {row.substantive > 0
            ? `${row.substantive} ${voteLabel(row.substantive)}`
            : "Awaiting responses"}
        </p>
        <Link
          href={`/women-representatives/${row.countySlug}`}
          className="mt-1 inline-block text-xs font-semibold underline text-nairobi-deep dark:text-warm-sand"
        >
          County profile
        </Link>
      </div>
      <div className="shrink-0 text-right">
        <p className="tabular-nums text-2xl font-bold leading-none text-nairobi-deep dark:text-warm-sand sm:text-[1.65rem]">
          {displayPct}
        </p>
        {row.published ? (
          <p className="mt-1 text-[10px] uppercase tracking-wide text-text-secondary">Positive approval</p>
        ) : null}
      </div>
    </article>
  );
}

export function NationalLiveRanking({
  poll,
  aggregate,
  live = false,
  updatedAt = null,
}: {
  poll: Poll;
  aggregate: NationalAggregatePayload;
  live?: boolean;
  updatedAt?: number | null;
}) {
  const [lang] = useLang();
  const [query, setQuery] = useState("");

  const voteLabel = (n: number) =>
    n === 1 ? (lang === "sw" ? "jibu" : "rating") : lang === "sw" ? "majibu" : "ratings";

  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const list = [...aggregate.rows];
    const eligible = list.filter((r) => r.published && r.rank != null);
    const ineligible = list.filter((r) => !r.published);
    eligible.sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999));
    ineligible.sort((a, b) => a.countyCode.localeCompare(b.countyCode));
    const ordered = [...eligible, ...ineligible];
    if (!needle) return ordered;
    return ordered.filter(
      (r) =>
        r.countyName.toLowerCase().includes(needle) ||
        r.representativeName.toLowerCase().includes(needle)
    );
  }, [aggregate.rows, query]);

  const lastUpdatedLabel =
    updatedAt != null
      ? new Intl.DateTimeFormat(lang === "sw" ? "sw-KE" : "en-KE", {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(updatedAt))
      : null;

  return (
    <div className="space-y-4">
      <NationalShareBar rows={aggregate.rows} acceptedCount={aggregate.acceptedCount} focus="rankings" />
      <header className="space-y-2 border-b border-border-subtle pb-4 dark:border-white/10">
        <h2 className="font-serif text-xl font-bold leading-tight text-nairobi-deep dark:text-warm-sand sm:text-2xl">
          {poll.title}
        </h2>
        <p className="text-sm font-semibold text-text-primary">
          2026 · All 47 counties · Assessment {aggregate.assessmentTerm}
          {live ? (
            <span className="ml-2 inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
              Live
            </span>
          ) : null}
        </p>
        <p className="text-sm text-text-secondary">
          {aggregate.acceptedCount.toLocaleString()} accepted votes · Rankings use this poll only.
        </p>
      </header>
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
        This is a voluntary online public opinion poll conducted by Sauti Mtaani. Results reflect the views of
        participating users and are not necessarily representative of all residents or registered voters in Kenya.
        This is not an official election or a scientifically representative survey.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <input
          type="search"
          className="input w-full sm:max-w-md"
          placeholder={lang === "sw" ? "Tafuta kaunti au mwakilishi" : "Search representative or county"}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <NationalRankingPosterDownload />
      </div>
      <ol className="grid list-none gap-3 sm:grid-cols-2">
        {rows.map((row) => (
          <li key={row.countyCode}>
            <NationalRankingCard row={row} voteLabel={voteLabel} />
          </li>
        ))}
      </ol>
      <RankingStats
        lang={lang}
        variant="national"
        acceptedCount={aggregate.acceptedCount}
        constituencyCount={aggregate.participatingCounties}
        wardCount={aggregate.eligiblePublishedCounties}
        lastUpdatedLabel={lastUpdatedLabel}
      />
      <p className="text-xs text-text-secondary">
        Positive approval = (Excellent + Good) ÷ substantive ratings. &ldquo;Insufficient information&rdquo; responses
        are reported separately and excluded from the denominator.         Percentages appear from the first substantive rating per county. See{" "}
        <Link href="/women-representatives/about" className="underline">
          how it works
        </Link>
        .
      </p>
    </div>
  );
}