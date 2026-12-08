import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";
import { buildNationalAggregate } from "@/lib/national-aggregates";
import { ogRowsFromRanked } from "@/lib/og-national-leaderboard";
import { OgNationalPosterLayout, posterDimensions } from "@/lib/og-national-poster";
import { logError } from "@/lib/observability";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const top = Math.min(20, Math.max(5, Number(url.searchParams.get("top") ?? 10) || 10));

  let rows = ogRowsFromRanked([], 0);
  let asOf = new Date().toISOString().slice(0, 10);
  try {
    const agg = await buildNationalAggregate();
    asOf = agg.updatedAt.slice(0, 10);
    rows = ogRowsFromRanked(agg.rows, top);
  } catch (err) {
    logError("poster.aggregate", err);
  }

  const { width, height } = posterDimensions(top);
  const filename = `sauti-women-reps-top-${top}-whatsapp.png`;

  try {
    return new ImageResponse(
      <OgNationalPosterLayout top={top} rows={rows} asOfDate={asOf} />,
      {
        width,
        height,
        headers: {
          "Content-Type": "image/png",
          "Content-Disposition": `attachment; filename="${filename}"`,
          "Cache-Control": "public, max-age=60",
        },
      }
    );
  } catch (err) {
    logError("poster.image_response", err);
    return NextResponse.json(
      { ok: false, message: "Could not generate poster image. Try again shortly." },
      { status: 500 }
    );
  }
}