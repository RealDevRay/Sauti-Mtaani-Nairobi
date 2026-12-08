import { describe, expect, it } from "vitest";
import {
  POSTER_MAX_DIM,
  POSTER_STORY_HEIGHT,
  POSTER_STORY_HEIGHT_FALLBACK,
  POSTER_STORY_WIDTH,
  POSTER_TOP8_HEIGHT,
  posterDimensions,
  posterHeightCandidates,
  posterListedCount,
} from "@/lib/og-national-poster";

describe("posterListedCount", () => {
  it("shows 8 or 20 leaders from top query", () => {
    expect(posterListedCount(8)).toBe(8);
    expect(posterListedCount(10)).toBe(8);
    expect(posterListedCount(20)).toBe(20);
  });
});

describe("posterDimensions", () => {
  it("uses tighter height for top 8 cards", () => {
    expect(posterDimensions(8)).toEqual({ width: POSTER_STORY_WIDTH, height: POSTER_TOP8_HEIGHT });
    expect(posterDimensions(20)).toEqual({ width: POSTER_STORY_WIDTH, height: POSTER_STORY_HEIGHT });
  });

  it("allows shorter fallback height when edge OG caps dimension", () => {
    expect(posterDimensions(8, POSTER_STORY_HEIGHT_FALLBACK)).toEqual({
      width: POSTER_STORY_WIDTH,
      height: POSTER_STORY_HEIGHT_FALLBACK,
    });
  });

  it("tries top-8 height before fallback", () => {
    expect(posterHeightCandidates(8)[0]).toBe(POSTER_TOP8_HEIGHT);
    expect(posterHeightCandidates(20)[0]).toBe(POSTER_STORY_HEIGHT);
    expect(POSTER_MAX_DIM).toBe(POSTER_STORY_HEIGHT);
  });
});