import { describe, expect, it } from "vitest";
import {
  OG_SHARE_CARD_ROW_HEIGHT,
  OG_SHARE_FOOTER_HEIGHT,
  OG_SHARE_HEIGHT,
  OG_SHARE_LEADER_COUNT,
  OG_SHARE_WIDTH,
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

describe("OG share dimensions", () => {
  it("uses landscape 1200×630 with top 3 leaders", () => {
    expect(OG_SHARE_WIDTH).toBe(1200);
    expect(OG_SHARE_HEIGHT).toBe(630);
    expect(OG_SHARE_LEADER_COUNT).toBe(3);
    expect(OG_SHARE_CARD_ROW_HEIGHT + OG_SHARE_FOOTER_HEIGHT).toBeLessThan(OG_SHARE_HEIGHT);
  });
});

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