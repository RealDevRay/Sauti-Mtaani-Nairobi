import { formatApprovalPct, orderRankedCounties } from "./national-approval";
import type { NationalAggregatePayload, NationalCountyPublicRow } from "./national-aggregates";
import { NATIONAL_PERFORMANCE_POLL_ID, NATIONAL_RESULTS_PATH } from "./national-constants";
import { pollSlug } from "./poll-slug";
import { womenRepBySlug } from "./women-reps-directory";

export const NATIONAL_PERFORMANCE_POLL_TITLE = "Women Representatives Performance Rankings 2026";

export const SITE_ORIGIN = "https://www.sautimtaani.site";

export function nationalPollSlug(): string {
  return pollSlug(NATIONAL_PERFORMANCE_POLL_ID, NATIONAL_PERFORMANCE_POLL_TITLE);
}

export function nationalRankingsUrl(origin = SITE_ORIGIN): string {
  return `${origin}${NATIONAL_RESULTS_PATH}`;
}

/** Live social card API (avoids Next opengraph-image immutable 1y CDN cache). */
export const NATIONAL_OG_IMAGE_API_PATH = "/api/og/national-rankings";

function nationalOgImageApiUrl(
  origin: string,
  variant: "rankings" | "ballot",
  version?: string
): string {
  const params = new URLSearchParams();
  if (variant === "ballot") params.set("variant", "ballot");
  if (version) params.set("v", version);
  const q = params.toString();
  return q ? `${origin}${NATIONAL_OG_IMAGE_API_PATH}?${q}` : `${origin}${NATIONAL_OG_IMAGE_API_PATH}`;
}

/** OG preview URL with a new key when the published standings change. */
export function nationalRankingsOgImageUrl(origin = SITE_ORIGIN, version?: string): string {
  return nationalOgImageApiUrl(origin, "rankings", version);
}

export function nationalBallotOgImageUrl(origin = SITE_ORIGIN, version?: string): string {
  return nationalOgImageApiUrl(origin, "ballot", version);
}

export async function nationalRankingsPreviewVersion(aggregate: NationalAggregatePayload): Promise<string> {
  const rows = topRankedRows(aggregate.rows, 3).map((row) => [
    row.countyCode, row.rank, row.representativeName, row.substantive, row.excellent + row.good, row.positiveApprovalPct,
  ]);
  const payload = new TextEncoder().encode(JSON.stringify([aggregate.acceptedCount, rows]));
  const digest = await crypto.subtle.digest("SHA-256", payload);
  return Array.from(new Uint8Array(digest).slice(0, 8), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

/** Stable public entry for share buttons, WhatsApp, and CTAs (redirects to the live ballot). */
export const NATIONAL_BALLOT_ENTRY_PATH = "/women-representatives/poll";

export function nationalBallotUrl(origin = SITE_ORIGIN): string {
  return `${origin}${NATIONAL_BALLOT_ENTRY_PATH}`;
}

/** Whether the header Share menu should promote the vote link vs live rankings. */
export function nationalShareFocus(pathname: string | null | undefined): "page" | "rankings" | "ballot" {
  if (!pathname) return "page";
  if (pathname === NATIONAL_RESULTS_PATH || pathname.startsWith(`${NATIONAL_RESULTS_PATH}/`)) return "rankings";
  const profileSlug = pathname.match(/^\/women-representatives\/([^/]+)\/?$/)?.[1];
  if (profileSlug && womenRepBySlug(profileSlug)) return "page";
  const ballotSlugPath = `/polls/${nationalPollSlug()}`;
  if (
    pathname === NATIONAL_BALLOT_ENTRY_PATH ||
    pathname === ballotSlugPath ||
    pathname.startsWith(`${ballotSlugPath}/`)
  ) {
    return "ballot";
  }
  if (pathname === "/women-representatives" || pathname.startsWith("/women-representatives/")) {
    return "ballot";
  }
  return "page";
}

export function topRankedRows(rows: NationalCountyPublicRow[], limit: number) {
  return orderRankedCounties(rows).slice(0, limit);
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
  const board = lines.length > 0 ? `${lines.join("\n")}\n` : "";
  if (lang === "sw") {
    const total = acceptedCount > 0 ? `${acceptedCount.toLocaleString("sw-KE")} kura zilizokubaliwa. ` : "";
    return `Ukadiriaji wa Utendaji wa Wawakilishi wa Wanawake 2026\n${board}${total}Tazama nafasi za sasa na wasifu wa wawakilishi.`;
  }
  const total = acceptedCount > 0 ? `${acceptedCount.toLocaleString("en-KE")} accepted votes. ` : "";
  return `${NATIONAL_PERFORMANCE_POLL_TITLE}\n${board}${total}See the live rankings and representative profiles.`;
}

export function nationalBallotShareText(lang: "en" | "sw" = "en"): string {
  if (lang === "sw") {
    return `Tathmini utendaji wa Mwakilishi wa Wanawake wa kaunti yako (2022–2027). Jibu moja kwa mtu:`;
  }
  return `Rate your county Woman Representative's performance (2022–2027). One vote per person:`;
}
