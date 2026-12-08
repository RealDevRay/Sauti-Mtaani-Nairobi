import { describe, expect, it } from "vitest";
import {
  POSTER_FILLED_HEIGHT,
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
    expect(POSTER_LEADER_COUNT_COMPACT).toBe(14);
  });
});

describe("posterDimensions", () => {
  it("uses filled height for 14 leaders to avoid bottom gap", () => {
    expect(posterDimensions(POSTER_LEADER_COUNT_COMPACT)).toEqual({
      width: POSTER_STORY_WIDTH,
      height: POSTER_FILLED_HEIGHT,
    });
  });

  it("allows shorter fallback height when edge OG caps dimension", () => {
    expect(posterDimensions(POSTER_LEADER_COUNT_COMPACT, POSTER_STORY_HEIGHT_FALLBACK)).toEqual({
      width: POSTER_STORY_WIDTH,
      height: POSTER_STORY_HEIGHT_FALLBACK,
    });
  });

  it("prefers filled height before OG fallback", () => {
    expect(posterHeightCandidates(POSTER_LEADER_COUNT_COMPACT)[0]).toBe(POSTER_FILLED_HEIGHT);
    expect(POSTER_MAX_DIM).toBe(POSTER_STORY_HEIGHT);
  });
});