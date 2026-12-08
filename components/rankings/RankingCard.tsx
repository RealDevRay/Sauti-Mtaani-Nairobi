"use client";
import { formatShare } from "@/lib/candidate-rank";
import { splitCandidateLabel } from "@/lib/candidate-images";
import { RepresentativePortrait } from "./RepresentativePortrait";

export interface RankingCardRow {
  key: string;
  label: string;
  votes: number;
  share: number;
  shareBarPct: number;
  rank: number;
  imageSources: string[];
}

export function RankingCard({
  row,
  voteLabel,
}: {
  row: RankingCardRow;
  voteLabel: (n: number) => string;
}) {
  const { name, subtitle } = splitCandidateLabel(row.label);
  const barLabel = `${name}: ${row.votes} ${voteLabel(row.votes)}, ${formatShare(row.share)}`;

  return (
    <article className="flex gap-3 rounded-lg border border-border-subtle bg-civic-white p-3 dark:border-white/10 dark:bg-white/5 sm:p-3.5">
      <div className="flex flex-col items-center gap-1">
        <span className="tabular-nums text-xs font-bold text-text-secondary" aria-hidden="true">
          #{row.rank}
        </span>
        <RepresentativePortrait label={row.label} sources={row.imageSources} />
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-base font-bold leading-snug text-nairobi-deep dark:text-warm-sand">{name}</h3>
        {subtitle ? (
          <p className="mt-0.5 text-xs font-medium text-text-secondary dark:text-stone-400">{subtitle}</p>
        ) : null}
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-sm bg-surface-muted dark:bg-white/10"
          role="img"
          aria-label={barLabel}
        >
          <div
            className="h-full rounded-sm bg-nairobi-deep transition-[width] dark:bg-warm-sand/90"
            style={{ width: `${Math.min(100, Math.max(0, row.shareBarPct))}%` }}
          />
        </div>
        <p className="mt-1.5 text-xs text-text-secondary">
          {row.votes} {voteLabel(row.votes)}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="tabular-nums text-2xl font-bold leading-none text-nairobi-deep dark:text-warm-sand sm:text-[1.65rem]">
          {formatShare(row.share)}
        </p>
      </div>
    </article>
  );
}