"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useLang } from "@/lib/use-lang";
import type { Poll } from "@/lib/polls";
import type { NationalAggregatePayload, NationalCountyPublicRow } from "@/lib/national-aggregates";
import { formatApprovalPct } from "@/lib/national-approval";
import { RankingHeader } from "@/components/rankings/RankingHeader";
import { RankingStats } from "@/components/rankings/RankingStats";
import { RankingMethodology } from "@/components/rankings/RankingMethodology";
import { RepresentativePortrait } from "@/components/rankings/RepresentativePortrait";

function NationalRankingCard({
  row,
  voteLabel,
}: {
  row: NationalCountyPublicRow;
  voteLabel: (n: number) => string;
}) {
  const displayPct = row.published ? formatApprovalPct(row.positiveApprovalPct) : "—";
  const barPct = row.published && row.positiveApprovalPct != null ? row.positiveApprovalPct : 0;
  const rankLabel = row.published && row.rank != null ? `#${row.rank}` : "—";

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
          {row.published
            ? `${row.substantive} ${voteLabel(row.substantive)}`
            : row.accepted > 0
              ? "Awaiting enough responses for publication"
              : "Awaiting responses"}
        </p>
        <Link
          href={`/women-representatives/${row.countySlug}`}
          className="mt-1 inline-block text-xs font-semibold underline text-nairobi-deep dark:text-warm-sand"
        >
          Evidence profile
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
      <header className="space-y-2 border-b border-border-subtle pb-4 dark:border-white/10">
        <p className="text-xs font-bold uppercase tracking-wider text-text-secondary">Sauti Mtaani</p>
        <h1 className="font-serif text-2xl font-bold uppercase tracking-tight text-nairobi-deep dark:text-warm-sand sm:text-3xl">
          Women Representatives Performance Rankings
        </h1>
        <p className="text-sm font-semibold text-text-primary">2026 · All 47 Counties</p>
        <p className="text-xs text-text-secondary">
          Assessment period {aggregate.assessmentTerm}. Citizen ratings only — not combined with documented
          achievements.
        </p>
      </header>
      <RankingHeader poll={poll} lang={lang} acceptedCount={aggregate.acceptedCount} live={live} />
      <RankingMethodology />
      <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-100">
        This is a voluntary online public opinion poll conducted by Sauti Mtaani. Results reflect the views of
        participating users and are not necessarily representative of all residents or registered voters in Kenya.
        This is not an official election or a scientifically representative survey.
      </p>
      <input
        type="search"
        className="input w-full"
        placeholder={lang === "sw" ? "Tafuta kaunti au mwakilishi" : "Search representative or county"}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
      />
      <ol className="grid list-none gap-3 sm:grid-cols-2">
        {rows.map((row) => (
          <li key={row.countyCode}>
            <NationalRankingCard row={row} voteLabel={voteLabel} />
          </li>
        ))}
      </ol>
      <RankingStats
        lang={lang}
        acceptedCount={aggregate.acceptedCount}
        constituencyCount={aggregate.participatingCounties}
        wardCount={aggregate.eligiblePublishedCounties}
        lastUpdatedLabel={lastUpdatedLabel}
        constituencyLabel={lang === "sw" ? "kaunti zilizoshiriki" : "participating counties"}
        wardLabel={lang === "sw" ? "matokeo yaliyochapishwa" : "published county results"}
      />
      <p className="text-xs text-text-secondary">
        Positive approval = (Excellent + Good) ÷ substantive ratings. &ldquo;Insufficient information&rdquo; responses
        are reported separately and excluded from the denominator. Counties need at least{" "}
        100 substantive ratings before percentages are published — see{" "}
        <Link href="/women-representatives/methodology" className="underline">
          methodology
        </Link>
        .
      </p>
    </div>
  );
}