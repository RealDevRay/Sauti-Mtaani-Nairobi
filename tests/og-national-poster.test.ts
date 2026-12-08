import { describe, expect, it } from "vitest";
import {
  POSTER_MAX_DIM,
  POSTER_WIDTH,
  posterDimensions,
  posterListedCount,
} from "@/lib/og-national-poster";

describe("posterListedCount", () => {
  it("shows 8 leaders for the Top 10 download (fits WhatsApp card)", () => {
    expect(posterListedCount(10)).toBe(8);
    expect(posterListedCount(20)).toBe(20);
  });
});

describe("posterDimensions", () => {
  it("keeps width and height within the OG renderer limit", () => {
    for (const count of [8, 20]) {
      const { width, height } = posterDimensions(count);
      expect(width).toBeLessThanOrEqual(POSTER_MAX_DIM);
      expect(height).toBeLessThanOrEqual(POSTER_MAX_DIM);
    }
  });

  it("uses 1080px width for WhatsApp", () => {
    expect(posterDimensions(8)).toEqual({ width: POSTER_WIDTH, height: 1080 });
    expect(posterDimensions(20)).toEqual({ width: POSTER_WIDTH, height: 1200 });
  });
});