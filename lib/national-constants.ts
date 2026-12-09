/** Stable IDs — never change after launch. */
export const NATIONAL_PERFORMANCE_POLL_ID = "a1111111-1111-4111-8111-111111111101";
export const NATIONAL_PERFORMANCE_QUESTION_ID = "a1111111-1111-4111-8111-111111111201";

export const NATIONAL_RATING_OPTION_IDS = {
  excellent: "a1111111-1111-4111-8111-111111112101",
  good: "a1111111-1111-4111-8111-111111112102",
  fair: "a1111111-1111-4111-8111-111111112103",
  poor: "a1111111-1111-4111-8111-111111112104",
  veryPoor: "a1111111-1111-4111-8111-111111112105",
  insufficient: "a1111111-1111-4111-8111-111111112106",
} as const;

export const NATIONAL_ASSESSMENT_TERM = "2022–2027";
export const NAIROBI_COUNTY_CODE = "047";

export const DEFAULT_NATIONAL_RANKING_THRESHOLD = 1;

/** County-by-county Women Rep leaderboard (not `/results/<slug>` option breakdown). */
export const NATIONAL_RESULTS_PATH = "/women-representatives/results";

export type NationalPosterFormat = "full" | "top10";
export const NATIONAL_POSTER_STORY_LIMIT = 10;

export function nationalPosterFilename(format: NationalPosterFormat): string {
  return format === "top10"
    ? "sauti-women-reps-top-10-whatsapp.png"
    : "sauti-women-reps-rankings-poster.png";
}

export function isNationalPerformancePoll(poll: {
  id: string;
  scope?: string | null;
  pollKind?: string | null;
}): boolean {
  return (
    poll.id === NATIONAL_PERFORMANCE_POLL_ID ||
    poll.scope === "national" ||
    poll.pollKind === "officeholder_performance"
  );
}
