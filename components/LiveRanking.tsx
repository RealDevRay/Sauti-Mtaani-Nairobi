"use client";
import { useLang } from "@/lib/use-lang";
import { optionLabel } from "@/lib/poll-lang";
import type { Poll } from "@/lib/polls";
import type { PollAggregate } from "@/lib/aggregates";
import { rankCandidates } from "@/lib/candidate-rank";
import { candidateImageSources } from "@/lib/candidate-images";
import { RankingHeader } from "@/components/rankings/RankingHeader";
import { RankingGrid } from "@/components/rankings/RankingGrid";
import { RankingStats } from "@/components/rankings/RankingStats";
import { RankingGeoExplorer } from "@/components/rankings/RankingGeoExplorer";
import { RankingMethodology } from "@/components/rankings/RankingMethodology";

/**
 * Live ranking view for single-choice candidate polls (e.g. Nairobi Woman Rep 2027).
 * Presentation lives under components/rankings/*; ordering comes from rankCandidates().
 */
export function LiveRanking({
  poll,
  agg,
  live = false,
  updatedAt = null,
}: {
  poll: Poll;
  agg: PollAggregate;
  live?: boolean;
  updatedAt?: number | null;
}) {
  const [lang] = useLang();

  const question = poll.questions.find((q) => q.type === "single_choice") ?? poll.questions[0];
  if (!question) return null;

  const idByLabel = new Map(
    question.options.map((o) => [optionLabel(o, lang), o.id] as const)
  );

  const rows = rankCandidates(
    question.options.map((o) => {
      const found = agg.choiceCounts.find(
        (c) => c.questionId === question.id && c.optionId === o.id
      );
      const votes = found ? (found.suppressed ?? 0) : 0;
      return { label: optionLabel(o, lang), votes };
    })
  ).map((r, i) => ({
    ...r,
    key: idByLabel.get(r.label) ?? r.label,
    rank: i + 1,
    imageSources: candidateImageSources(r.label),
  }));

  const activeConstituencies = agg.demographicBreakdown.filter(
    (d) => d.dimension === "constituency" && typeof d.n === "number" && d.n > 0
  );
  const activeWards = agg.demographicBreakdown.filter(
    (d) => d.dimension === "ward" && typeof d.n === "number" && d.n > 0
  );

  const voteLabel = (n: number) =>
    n === 1 ? (lang === "sw" ? "jibu" : "response") : lang === "sw" ? "majibu" : "responses";

  const lastUpdatedLabel =
    updatedAt != null
      ? new Intl.DateTimeFormat(lang === "sw" ? "sw-KE" : "en-KE", {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(new Date(updatedAt))
      : null;

  return (
    <div className="space-y-4">
      <RankingHeader poll={poll} lang={lang} acceptedCount={agg.acceptedCount} live={live} />
      <RankingMethodology />
      <RankingGrid rows={rows} voteLabel={voteLabel} />
      <RankingStats
        lang={lang}
        acceptedCount={agg.acceptedCount}
        constituencyCount={activeConstituencies.length}
        wardCount={activeWards.length}
        lastUpdatedLabel={lastUpdatedLabel}
      />
      <RankingGeoExplorer agg={agg} lang={lang} />
    </div>
  );
}