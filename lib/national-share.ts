import { formatApprovalPct } from "./national-approval";
import type { NationalCountyPublicRow } from "./national-aggregates";
import { NATIONAL_PERFORMANCE_POLL_ID } from "./national-constants";
import { pollSlug } from "./poll-slug";

export const NATIONAL_PERFORMANCE_POLL_TITLE = "Women Representatives Performance Rankings 2026";

export const SITE_ORIGIN = "https://www.sautimtaani.site";

export function nationalPollSlug(): string {
  return pollSlug(NATIONAL_PERFORMANCE_POLL_ID, NATIONAL_PERFORMANCE_POLL_TITLE);
}

export function nationalRankingsUrl(origin = SITE_ORIGIN): string {
  return `${origin}/women-representatives/results`;
}

export function nationalBallotUrl(origin = SITE_ORIGIN): string {
  return `${origin}/polls/${nationalPollSlug()}`;
}

export function topRankedRows(rows: NationalCountyPublicRow[], limit: number) {
  return rows
    .filter((r) => r.rank != null && r.positiveApprovalPct != null)
    .sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99))
    .slice(0, limit);
}

export function leaderboardShareLines(rows: NationalCountyPublicRow[], limit = 3): string[] {
  return topRankedRows(rows, limit).map(
    (r) =>
      `#${r.rank} ${r.representativeName} (${r.countyName}) ${formatApprovalPct(r.positiveApprovalPct)}`
  );
}

export function nationalRankingsShareText(
  rows: NationalCountyPublicRow[],
  acceptedCount: number,
  lang: "en" | "sw" = "en"
): string {
  const lines = leaderboardShareLines(rows, 3);
  const board = lines.length > 0 ? lines.join(" · ") : lang === "sw" ? "Matokeo ya moja kwa moja" : "Live county rankings";
  if (lang === "sw") {
    return `🏆 ${NATIONAL_PERFORMANCE_POLL_TITLE}\n${board}\n${acceptedCount.toLocaleString()} kura. Tathmini Mwakilishi wa Wanawake wa kaunti yako — jibu moja kwa mtu:`;
  }
  return `🏆 ${NATIONAL_PERFORMANCE_POLL_TITLE}\n${board}\n${acceptedCount.toLocaleString()} votes. Rate your county Woman Representative — one vote per person:`;
}

export function nationalBallotShareText(lang: "en" | "sw" = "en"): string {
  if (lang === "sw") {
    return `Tathmini utendaji wa Mwakilishi wa Wanawake wa kaunti yako (2022–2027). Jibu moja kwa mtu:`;
  }
  return `Rate your county Woman Representative's performance (2022–2027). One vote per person:`;
}