import { NATIONAL_RATING_OPTION_IDS } from "./national-constants";

export type PerformanceRatingKey =
  | "excellent"
  | "good"
  | "fair"
  | "poor"
  | "very_poor"
  | "insufficient";

const OPTION_TO_KEY: Record<string, PerformanceRatingKey> = {
  [NATIONAL_RATING_OPTION_IDS.excellent]: "excellent",
  [NATIONAL_RATING_OPTION_IDS.good]: "good",
  [NATIONAL_RATING_OPTION_IDS.fair]: "fair",
  [NATIONAL_RATING_OPTION_IDS.poor]: "poor",
  [NATIONAL_RATING_OPTION_IDS.veryPoor]: "very_poor",
  [NATIONAL_RATING_OPTION_IDS.insufficient]: "insufficient",
};

export interface CountyRatingCounts {
  countyCode: string;
  accepted: number;
  excellent: number;
  good: number;
  fair: number;
  poor: number;
  very_poor: number;
  insufficient: number;
}

export interface CountyApprovalResult extends CountyRatingCounts {
  substantive: number;
  positiveApprovalPct: number | null;
  neutralPct: number | null;
  negativePct: number | null;
  rankEligible: boolean;
  rank: number | null;
}

export function ratingKeyFromOptionId(optionId: string): PerformanceRatingKey | null {
  return OPTION_TO_KEY[optionId] ?? null;
}

export function computeCountyApproval(
  counts: CountyRatingCounts,
  eligibilityThreshold: number
): CountyApprovalResult {
  const substantive =
    counts.excellent + counts.good + counts.fair + counts.poor + counts.very_poor;
  const positiveApprovalPct =
    substantive > 0 ? ((counts.excellent + counts.good) / substantive) * 100 : null;
  const neutralPct = substantive > 0 ? (counts.fair / substantive) * 100 : null;
  const negativePct =
    substantive > 0 ? ((counts.poor + counts.very_poor) / substantive) * 100 : null;
  const rankEligible = substantive >= eligibilityThreshold;
  return {
    ...counts,
    substantive,
    positiveApprovalPct,
    neutralPct,
    negativePct,
    rankEligible,
    rank: null,
  };
}

/** Assign ranks among eligible counties only; ties share the same rank (dense). */
export function rankEligibleCounties(rows: CountyApprovalResult[]): CountyApprovalResult[] {
  const eligible = rows
    .filter((r) => r.rankEligible && r.positiveApprovalPct !== null)
    .sort((a, b) => {
      const diff = (b.positiveApprovalPct ?? 0) - (a.positiveApprovalPct ?? 0);
      if (diff !== 0) return diff;
      return a.countyCode.localeCompare(b.countyCode);
    });
  let rank = 0;
  let lastPct: number | null = null;
  const rankByCode = new Map<string, number>();
  for (const row of eligible) {
    const pct = row.positiveApprovalPct ?? 0;
    if (lastPct === null || pct !== lastPct) {
      rank += 1;
      lastPct = pct;
    }
    rankByCode.set(row.countyCode, rank);
  }
  return rows.map((r) => ({
    ...r,
    rank: r.rankEligible ? rankByCode.get(r.countyCode) ?? null : null,
  }));
}

type LeaderboardRow = Pick<CountyApprovalResult, "rank" | "positiveApprovalPct"> &
  Partial<Pick<CountyApprovalResult, "substantive" | "countyCode">>;

export function orderRankedCounties<Row extends LeaderboardRow>(rows: readonly Row[]) {
  return rows
    .filter((row): row is Row & { rank: number; positiveApprovalPct: number } =>
      row.rank !== null && row.positiveApprovalPct !== null
    )
    .sort((a, b) =>
      a.rank - b.rank ||
      (b.substantive ?? 0) - (a.substantive ?? 0) ||
      (a.countyCode ?? "").localeCompare(b.countyCode ?? "")
    );
}

export function formatApprovalPct(pct: number | null): string {
  if (pct === null) return "—";
  return `${pct.toFixed(1)}%`;
}
