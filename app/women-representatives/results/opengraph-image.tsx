import { ImageResponse } from "next/og";
import { buildNationalAggregate } from "@/lib/national-aggregates";
import { OgNationalLeaderboardLayout, ogRowsFromRanked } from "@/lib/og-national-leaderboard";
import { NATIONAL_PERFORMANCE_POLL_TITLE } from "@/lib/national-share";

export const dynamic = "force-dynamic";

export const alt = "Women Representatives Performance Rankings 2026 — live leaderboard";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  let rows: ReturnType<typeof ogRowsFromRanked> = [];
  let accepted = 0;
  try {
    const agg = await buildNationalAggregate();
    accepted = agg.acceptedCount;
    rows = ogRowsFromRanked(agg.rows, 5);
  } catch {
    /* empty */
  }

  return new ImageResponse(
    (
      <OgNationalLeaderboardLayout
        title={NATIONAL_PERFORMANCE_POLL_TITLE}
        subtitle="Top counties by positive approval · All 47 counties"
        rows={rows}
        footer={
          accepted > 0
            ? `${accepted.toLocaleString()} citizen ratings · Voluntary online poll`
            : "Rate your county Woman Representative · One vote per person"
        }
      />
    ),
    size
  );
}