import { ImageResponse } from "next/og";
import { buildNationalAggregate } from "@/lib/national-aggregates";
import { womenRepByCountyCode, womenRepPortraitSources } from "@/lib/women-reps-directory";
import { ogRowsFromRanked, type OgLeaderRow } from "@/lib/og-national-leaderboard";
import {
  OgNationalPosterLayout,
  posterDimensions,
  posterHeightCandidates,
  posterListedCount,
} from "@/lib/og-national-poster";
import { SITE_ORIGIN } from "@/lib/national-share";
import { logError } from "@/lib/observability";

export function parsePosterTop(searchParams: URLSearchParams): number {
  return Math.min(20, Math.max(5, Number(searchParams.get("top") ?? 10) || 10));
}

async function imageToBytes(image: ImageResponse): Promise<ArrayBuffer> {
  const bytes = await image.arrayBuffer();
  if (!bytes.byteLength) throw new Error("poster_empty");
  return bytes;
}

/** Site-themed story PNG (1080×1920 when supported; portrait thumbnails when consent allows). */
export async function renderNationalPosterPng(requestedTop: number): Promise<{
  bytes: ArrayBuffer;
  filename: string;
}> {
  const listedCount = posterListedCount(requestedTop);
  let rows = ogRowsFromRanked([], 0);
  let asOf = new Date().toISOString().slice(0, 10);
  let accepted = 0;
  try {
    const agg = await buildNationalAggregate();
    asOf = agg.updatedAt.slice(0, 10);
    accepted = agg.acceptedCount;
    rows = ogRowsFromRanked(
      agg.rows.map((r) => {
        const entry = womenRepByCountyCode(r.countyCode);
        const kewopa = entry ? womenRepPortraitSources(entry) : [];
        return { ...r, portraitSources: [...kewopa, ...r.portraitSources] };
      }),
      listedCount,
      SITE_ORIGIN
    );
  } catch (err) {
    logError("poster.aggregate", err);
  }

  const filename =
    requestedTop <= 10
      ? `sauti-women-reps-story-top-${listedCount}.png`
      : `sauti-women-reps-story-top-20.png`;

  const caps = [...new Set([listedCount, 8, 5, 3])].filter((n) => n <= listedCount);
  const heights = posterHeightCandidates();
  const stripPortraits = (list: OgLeaderRow[]): OgLeaderRow[] =>
    list.map(({ portraitUrl: _p, ...rest }) => rest);

  let lastErr: unknown;
  for (const cap of caps) {
    const slice = rows.slice(0, cap);
    for (const canvasHeight of heights) {
      const dims = posterDimensions(cap, canvasHeight);
      for (const attemptRows of [slice, stripPortraits(slice)]) {
        try {
          const image = new ImageResponse(
            (
              <OgNationalPosterLayout
                listedCount={cap}
                requestedTop={requestedTop}
                rows={attemptRows}
                asOfDate={asOf}
                acceptedCount={accepted}
                canvasHeight={canvasHeight}
              />
            ),
            { width: dims.width, height: dims.height }
          );
          return { bytes: await imageToBytes(image), filename };
        } catch (err) {
          lastErr = err;
        }
      }
    }
  }

  logError("poster.image_response", lastErr);
  throw lastErr ?? new Error("poster_render_failed");
}