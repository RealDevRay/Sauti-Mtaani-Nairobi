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
  it("always uses the compact story leader count", () => {
    expect(posterListedCount()).toBe(POSTER_LEADER_COUNT_COMPACT);
    expect(posterListedCount(20)).toBe(POSTER_LEADER_COUNT_COMPACT);
  });
});

describe("posterDimensions", () => {
  it("uses full story height", () => {
    expect(posterDimensions(POSTER_LEADER_COUNT_COMPACT)).toEqual({
      width: POSTER_STORY_WIDTH,
      height: POSTER_STORY_HEIGHT,
    });
  });

  it("allows shorter fallback height when edge OG caps dimension", () => {
    expect(posterDimensions(POSTER_LEADER_COUNT_COMPACT, POSTER_STORY_HEIGHT_FALLBACK)).toEqual({
      width: POSTER_STORY_WIDTH,
      height: POSTER_STORY_HEIGHT_FALLBACK,
    });
  });

  it("tries full story height before OG-safe fallback", () => {
    expect(posterHeightCandidates(POSTER_LEADER_COUNT_COMPACT)[0]).toBe(POSTER_STORY_HEIGHT);
    expect(POSTER_MAX_DIM).toBe(POSTER_STORY_HEIGHT);
  });
});