import { ImageResponse } from "next/og";
import { buildNationalAggregate } from "@/lib/national-aggregates";
import { OgNationalLeaderboardLayout, ogRowsFromRanked } from "@/lib/og-national-leaderboard";
import { NATIONAL_PERFORMANCE_POLL_TITLE } from "@/lib/national-share";
import { OgNationalPosterLayout, posterDimensions } from "@/lib/og-national-poster";

export function parsePosterTop(searchParams: URLSearchParams): number {
  return Math.min(20, Math.max(5, Number(searchParams.get("top") ?? 10) || 10));
}

async function rowsForTop(top: number) {
  let rows = ogRowsFromRanked([], 0);
  let asOf = new Date().toISOString().slice(0, 10);
  let accepted = 0;
  try {
    const agg = await buildNationalAggregate();
    asOf = agg.updatedAt.slice(0, 10);
    accepted = agg.acceptedCount;
    rows = ogRowsFromRanked(agg.rows, top);
  } catch {
    /* render with empty rows */
  }
  return { rows, asOf, accepted };
}

async function imageToBytes(image: ImageResponse): Promise<ArrayBuffer> {
  const bytes = await image.arrayBuffer();
  if (!bytes.byteLength) throw new Error("poster_empty");
  return bytes;
}

/** Build rankings poster PNG bytes (1080px wide, WhatsApp-friendly). */
export async function renderNationalPosterPng(top: number): Promise<{
  bytes: ArrayBuffer;
  filename: string;
}> {
  const { rows, asOf, accepted } = await rowsForTop(top);
  const { width, height } = posterDimensions(top);
  const filename = `sauti-women-reps-top-${top}-whatsapp.png`;

  try {
    const image = new ImageResponse(
      <OgNationalPosterLayout top={top} rows={rows} asOfDate={asOf} />,
      { width, height }
    );
    return { bytes: await imageToBytes(image), filename };
  } catch {
    // Guaranteed Satori-safe layout (same as live OG image) — top 5 snapshot.
    const snapshot = rows.slice(0, 5);
    const image = new ImageResponse(
      (
        <OgNationalLeaderboardLayout
          title={NATIONAL_PERFORMANCE_POLL_TITLE}
          subtitle={`Top ${top} counties · share on WhatsApp`}
          rows={snapshot}
          footer={
            accepted > 0
              ? `${accepted.toLocaleString()} ratings · ${asOf} · sautimtaani.site`
              : `Live rankings · sautimtaani.site · ${asOf}`
          }
        />
      ),
      { width: 1200, height: 630 }
    );
    return { bytes: await imageToBytes(image), filename: `sauti-women-reps-top-${top}-snapshot.png` };
  }
}