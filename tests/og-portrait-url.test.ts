import { describe, expect, it } from "vitest";
import { ogRowsFromRanked } from "@/lib/og-national-leaderboard";

describe("ogRowsFromRanked portrait URLs", () => {
  it("uses og-portrait JPEG API (same WebP as site) for county code", () => {
    const rows = ogRowsFromRanked(
      [
        {
          rank: 1,
          representativeName: "Esther Passaris",
          countyName: "Nairobi",
          countyCode: "047",
          countySlug: "nairobi",
          positiveApprovalPct: 95.1,
          portraitSources: ["/images/women-reps/047-nairobi.webp"],
        },
      ],
      1
    );
    expect(rows[0].portraitUrl).toBe("https://www.sautimtaani.site/api/og-portrait?code=047");
    expect(rows[0].countyCode).toBe("047");
  });
});