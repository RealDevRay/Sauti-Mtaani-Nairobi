import { ImageResponse } from "next/og";
import { buildNationalAggregate } from "@/lib/national-aggregates";
import { ogRowsFromRanked, type OgLeaderRow } from "@/lib/og-national-leaderboard";
import {
  OgNationalOpenGraphLayout,
  OG_SHARE_HEIGHT,
  OG_SHARE_LEADER_COUNT,
  OG_SHARE_WIDTH,
} from "@/lib/og-national-poster";
import { NATIONAL_PERFORMANCE_POLL_ID } from "@/lib/national-constants";
import { SITE_ORIGIN } from "@/lib/national-share";

export type NationalOgVariant = "rankings" | "ballot";

/** Dynamic OG PNG — top leaders match live rankings (same data as the story poster). */
export async function createNationalPerformanceOgImage(
  variant: NationalOgVariant = "rankings"
): Promise<ImageResponse> {
  let rows: OgLeaderRow[] = [];
  let accepted = 0;
  let asOf = new Date().toISOString().slice(0, 10);
  try {
    const agg = await buildNationalAggregate(NATIONAL_PERFORMANCE_POLL_ID);
    accepted = agg.acceptedCount;
    asOf = agg.updatedAt.slice(0, 10);
    rows = ogRowsFromRanked(agg.rows, OG_SHARE_LEADER_COUNT, SITE_ORIGIN);
  } catch {
    /* empty leaders — layout shows placeholder */
  }

  const stripPortraits = (list: OgLeaderRow[]): OgLeaderRow[] =>
    list.map(({ portraitUrl: _p, ...rest }) => rest);

  for (const attemptRows of [rows, stripPortraits(rows)]) {
    try {
      return new ImageResponse(
        (
          <OgNationalOpenGraphLayout
            variant={variant}
            rows={attemptRows}
            acceptedCount={accepted}
            asOfDate={asOf}
          />
        ),
        { width: OG_SHARE_WIDTH, height: OG_SHARE_HEIGHT }
      );
    } catch {
      /* retry without portraits */
    }
  }

  return new ImageResponse(
    (
      <OgNationalOpenGraphLayout
        variant={variant}
        rows={[]}
        acceptedCount={accepted}
        asOfDate={asOf}
      />
    ),
    { width: OG_SHARE_WIDTH, height: OG_SHARE_HEIGHT }
  );
}

export async function renderNationalPerformanceOgPng(
  variant: NationalOgVariant = "rankings"
): Promise<ArrayBuffer> {
  const image = await createNationalPerformanceOgImage(variant);
  return image.arrayBuffer();
}