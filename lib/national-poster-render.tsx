import { ImageResponse } from "next/og";
import { buildNationalAggregate } from "@/lib/national-aggregates";
import { ogRowsFromRanked } from "@/lib/og-national-leaderboard";
import {
  OgNationalPosterLayout,
  posterDimensions,
  posterListedCount,
} from "@/lib/og-national-poster";
import { logError } from "@/lib/observability";

export function parsePosterTop(searchParams: URLSearchParams): number {
  return Math.min(20, Math.max(5, Number(searchParams.get("top") ?? 10) || 10));
}

async function imageToBytes(image: ImageResponse): Promise<ArrayBuffer> {
  const bytes = await image.arrayBuffer();
  if (!bytes.byteLength) throw new Error("poster_empty");
  return bytes;
}

/** Site-themed WhatsApp PNG — names & scores only, no portrait photos. */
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
    rows = ogRowsFromRanked(agg.rows, listedCount);
  } catch (err) {
    logError("poster.aggregate", err);
  }

  const { width, height } = posterDimensions(listedCount);
  const filename =
    requestedTop <= 10
      ? `sauti-women-reps-top-${listedCount}-whatsapp.png`
      : `sauti-women-reps-top-20-whatsapp.png`;

  const caps = [...new Set([listedCount, 8, 5, 3])].filter((n) => n <= listedCount);
  let lastErr: unknown;
  for (const cap of caps) {
    const slice = rows.slice(0, cap);
    const dims = posterDimensions(cap);
    try {
      const image = new ImageResponse(
        (
          <OgNationalPosterLayout
            listedCount={cap}
            requestedTop={requestedTop}
            rows={slice}
            asOfDate={asOf}
            acceptedCount={accepted}
          />
        ),
        { width: dims.width, height: dims.height }
      );
      return { bytes: await imageToBytes(image), filename };
    } catch (err) {
      lastErr = err;
    }
  }

  logError("poster.image_response", lastErr);
  throw lastErr ?? new Error("poster_render_failed");
}