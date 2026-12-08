import { describe, expect, it } from "vitest";
import {
  POSTER_LEADER_COUNT_COMPACT,
  POSTER_MAX_DIM,
  POSTER_STORY_HEIGHT,
  POSTER_STORY_HEIGHT_FALLBACK,
  POSTER_STORY_WIDTH,
  posterDimensions,
  posterHeightCandidates,
  posterListedCount,
} from "@/lib/og-national-poster";

describe("posterListedCount", () => {
  it("shows 14 leaders on compact story and 20 on full story", () => {
    expect(posterListedCount(14)).toBe(POSTER_LEADER_COUNT_COMPACT);
    expect(posterListedCount(8)).toBe(POSTER_LEADER_COUNT_COMPACT);
    expect(posterListedCount(20)).toBe(20);
  });
});

describe("posterDimensions", () => {
  it("uses full story height for compact and top-20 posters", () => {
    expect(posterDimensions(14)).toEqual({ width: POSTER_STORY_WIDTH, height: POSTER_STORY_HEIGHT });
    expect(posterDimensions(20)).toEqual({ width: POSTER_STORY_WIDTH, height: POSTER_STORY_HEIGHT });
  });

  it("allows shorter fallback height when edge OG caps dimension", () => {
    expect(posterDimensions(14, POSTER_STORY_HEIGHT_FALLBACK)).toEqual({
      width: POSTER_STORY_WIDTH,
      height: POSTER_STORY_HEIGHT_FALLBACK,
    });
  });

  it("tries full story height before OG-safe fallback", () => {
    expect(posterHeightCandidates(14)[0]).toBe(POSTER_STORY_HEIGHT);
    expect(posterHeightCandidates(20)[0]).toBe(POSTER_STORY_HEIGHT);
    expect(POSTER_MAX_DIM).toBe(POSTER_STORY_HEIGHT);
  });
});