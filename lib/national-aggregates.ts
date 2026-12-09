import { createSupabaseServiceClient } from "./supabase-server";
import { NATIONAL_PERFORMANCE_POLL_ID } from "./national-constants";
import {
  type CountyApprovalResult,
  type CountyRatingCounts,
  computeCountyApproval,
  rankEligibleCounties,
  ratingKeyFromOptionId,
} from "./national-approval";
import { womenRepByCountyCode, womenRepEntries } from "./women-reps-directory";
import { portraitSourcesForRep } from "./women-reps-directory";
import { getNationalRankingEligibilityThreshold } from "./national-threshold";

export interface NationalCountyPublicRow extends CountyApprovalResult {
  countyName: string;
  countySlug: string;
  representativeId: string;
  representativeName: string;
  portraitSources: string[];
  /** True when substantive count is published (at or above eligibility threshold). */
  published: boolean;
}

export interface NationalAggregatePayload {
  pollId: string;
  acceptedCount: number;
  participatingCounties: number;
  eligiblePublishedCounties: number;
  assessmentTerm: string;
  updatedAt: string;
  rows: NationalCountyPublicRow[];
}

function emptyCounts(code: string): CountyRatingCounts {
  return {
    countyCode: code,
    accepted: 0,
    excellent: 0,
    good: 0,
    fair: 0,
    poor: 0,
    very_poor: 0,
    insufficient: 0,
  };
}

/** Grouped aggregation in Postgres — does not load all submissions into memory. */
export async function fetchNationalRatingCounts(
  pollId: string = NATIONAL_PERFORMANCE_POLL_ID
): Promise<Map<string, CountyRatingCounts>> {
  const byCounty = new Map(womenRepEntries().map((e) => [e.code, emptyCounts(e.code)]));
  try {
    const sb = await createSupabaseServiceClient();
    const { data: acceptedGroups, error: accErr } = await sb.rpc("national_submission_counts_by_county", {
      p_poll_id: pollId,
    });
    if (accErr) throw accErr;
    for (const row of (acceptedGroups as { county_code: string; cnt: number }[] | null) ?? []) {
      const bucket = byCounty.get(row.county_code);
      if (bucket) bucket.accepted = Number(row.cnt) || 0;
    }
    const { data: grouped, error } = await sb.rpc("national_performance_option_counts", {
      p_poll_id: pollId,
    });
    if (error) throw error;
    for (const row of (grouped as { county_code: string; option_id: string; cnt: number }[] | null) ?? []) {
      const bucket = byCounty.get(row.county_code);
      const key = ratingKeyFromOptionId(row.option_id);
      if (!bucket || !key) continue;
      const n = Number(row.cnt);
      if (!Number.isFinite(n)) continue;
      if (key === "excellent") bucket.excellent += n;
      else if (key === "good") bucket.good += n;
      else if (key === "fair") bucket.fair += n;
      else if (key === "poor") bucket.poor += n;
      else if (key === "very_poor") bucket.very_poor += n;
      else if (key === "insufficient") bucket.insufficient += n;
    }
    return byCounty;
  } catch (err) {
    console.error("[national-aggregates] fetchNationalRatingCounts failed:", err);
    throw err;
  }
}

export async function buildNationalAggregate(
  pollId: string = NATIONAL_PERFORMANCE_POLL_ID
): Promise<NationalAggregatePayload> {
  const threshold = await getNationalRankingEligibilityThreshold();
  const countsMap = await fetchNationalRatingCounts(pollId);
  const computed = [...countsMap.values()].map((c) => computeCountyApproval(c, threshold));
  const ranked = rankEligibleCounties(computed);
  let acceptedCount = 0;
  let participating = 0;
  let eligiblePublished = 0;

  const rows: NationalCountyPublicRow[] = ranked.map((r) => {
    const entry = womenRepByCountyCode(r.countyCode);
    acceptedCount += r.accepted;
    if (r.accepted > 0) participating += 1;
    const published = r.substantive > 0 && r.rankEligible;
    if (published) eligiblePublished += 1;
    const repName = entry?.displayName ?? "—";
    const showScores = r.substantive > 0;
    return {
      ...r,
      countyName: entry?.county ?? r.countyCode,
      countySlug: entry?.slug ?? r.countyCode,
      representativeId: entry?.repId ?? "",
      representativeName: repName,
      portraitSources: entry ? portraitSourcesForRep(entry) : [],
      published,
      positiveApprovalPct: showScores ? r.positiveApprovalPct : null,
      neutralPct: showScores ? r.neutralPct : null,
      negativePct: showScores ? r.negativePct : null,
      rank: published ? r.rank : null,
      substantive: r.substantive,
    };
  });

  rows.sort((a, b) => a.countyCode.localeCompare(b.countyCode));

  return {
    pollId,
    acceptedCount,
    participatingCounties: participating,
    eligiblePublishedCounties: eligiblePublished,
    assessmentTerm: "2022–2027",
    updatedAt: new Date().toISOString(),
    rows,
  };
}