import { describe, expect, it } from "vitest";
import { POSTER_MAX_DIM, POSTER_WIDTH, posterDimensions } from "@/lib/og-national-poster";

describe("posterDimensions", () => {
  it("keeps width and height within the OG renderer limit", () => {
    for (const top of [10, 20]) {
      const { width, height } = posterDimensions(top);
      expect(width).toBeLessThanOrEqual(POSTER_MAX_DIM);
      expect(height).toBeLessThanOrEqual(POSTER_MAX_DIM);
    }
  });

  it("uses 1080px width for WhatsApp-friendly portrait/square posters", () => {
    expect(posterDimensions(10)).toEqual({ width: POSTER_WIDTH, height: 1080 });
    expect(posterDimensions(20)).toEqual({ width: POSTER_WIDTH, height: 1200 });
  });
});