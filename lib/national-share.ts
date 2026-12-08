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

/** OG preview URL; pass aggregate `updatedAt` so crawlers refresh when rankings shift. */
export function nationalRankingsOgImageUrl(origin = SITE_ORIGIN, version?: string): string {
  return nationalOgImageApiUrl(origin, "rankings", version);
}

export function nationalBallotOgImageUrl(origin = SITE_ORIGIN, version?: string): string {
  return nationalOgImageApiUrl(origin, "ballot", version);
}

/** Rankings page URL for share menus — optional bust helps messengers refetch link previews. */
export function nationalRankingsSharePageUrl(origin = SITE_ORIGIN, cacheBust?: string): string {
  const base = `${origin}/women-representatives/results`;
  if (!cacheBust) return base;
  return `${base}?v=${encodeURIComponent(cacheBust)}`;
}

/** Stable public entry for share buttons, WhatsApp, and CTAs (redirects to the live ballot). */
export const NATIONAL_BALLOT_ENTRY_PATH = "/women-representatives/poll";

export function nationalBallotUrl(origin = SITE_ORIGIN): string {
  return `${origin}${NATIONAL_BALLOT_ENTRY_PATH}`;
}

/** Whether the header Share menu should promote the vote link vs live rankings. */
export function nationalShareFocus(pathname: string | null | undefined): "page" | "rankings" | "ballot" {
  if (!pathname) return "page";
  if (pathname.includes("/women-representatives/results")) return "rankings";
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