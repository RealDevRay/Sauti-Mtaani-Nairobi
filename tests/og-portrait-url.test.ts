import { describe, expect, it } from "vitest";
import { ogRowsFromRanked } from "@/lib/og-national-leaderboard";

describe("ogRowsFromRanked portrait URLs", () => {
  it("skips WebP and uses first JPEG/PNG source for OG poster", () => {
    const rows = ogRowsFromRanked(
      [
        {
          rank: 1,
          representativeName: "Esther Passaris",
          countyName: "Nairobi",
          positiveApprovalPct: 95.1,
          portraitSources: [
            "/images/women-reps/047-nairobi.webp",
            "https://www.kewopa.org/wp-content/uploads/2022/10/images-13.jpg",
          ],
        },
      ],
      1
    );
    expect(rows[0].portraitUrl).toBe("https://www.kewopa.org/wp-content/uploads/2022/10/images-13.jpg");
    expect(rows[0].ratingCount).toBe(0);
  });
});