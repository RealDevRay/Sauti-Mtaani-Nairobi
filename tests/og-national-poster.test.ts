import { describe, expect, it } from "vitest";
import {
  POSTER_MAX_DIM,
  POSTER_STORY_HEIGHT,
  POSTER_STORY_HEIGHT_FALLBACK,
  POSTER_STORY_WIDTH,
  posterDimensions,
  posterHeightCandidates,
  posterListedCount,
} from "@/lib/og-national-poster";

describe("posterListedCount", () => {
  it("shows 8 leaders for compact story and 20 for full story", () => {
    expect(posterListedCount(10)).toBe(8);
    expect(posterListedCount(20)).toBe(20);
  });
});

describe("posterDimensions", () => {
  it("targets 1080×1920 story size", () => {
    expect(posterDimensions(8)).toEqual({ width: POSTER_STORY_WIDTH, height: POSTER_STORY_HEIGHT });
    expect(posterDimensions(20)).toEqual({ width: POSTER_STORY_WIDTH, height: POSTER_STORY_HEIGHT });
  });

  it("allows shorter fallback height when edge OG caps dimension", () => {
    expect(posterDimensions(8, POSTER_STORY_HEIGHT_FALLBACK)).toEqual({
      width: POSTER_STORY_WIDTH,
      height: POSTER_STORY_HEIGHT_FALLBACK,
    });
  });

  it("tries shorter OG-safe height before full story height", () => {
    expect(posterHeightCandidates()[0]).toBe(POSTER_STORY_HEIGHT_FALLBACK);
    expect(POSTER_MAX_DIM).toBe(POSTER_STORY_HEIGHT);
  });
});