import { describe, expect, it } from "vitest";
import {
  NATIONAL_BALLOT_ENTRY_PATH,
  nationalBallotUrl,
  nationalRankingsOgImageUrl,
  nationalShareFocus,
  nationalPollSlug,
} from "@/lib/national-share";

describe("national share URLs", () => {
  it("uses the short vote entry path for ballot shares", () => {
    expect(NATIONAL_BALLOT_ENTRY_PATH).toBe("/women-representatives/poll");
    expect(nationalBallotUrl("https://www.sautimtaani.site")).toBe(
      "https://www.sautimtaani.site/women-representatives/poll"
    );
  });

  it("versions rankings OG image when aggregate updates", () => {
    expect(nationalRankingsOgImageUrl("https://www.sautimtaani.site")).toBe(
      "https://www.sautimtaani.site/women-representatives/results/opengraph-image"
    );
    expect(nationalRankingsOgImageUrl("https://www.sautimtaani.site", "2026-12-09T12:00:00Z")).toBe(
      "https://www.sautimtaani.site/women-representatives/results/opengraph-image?v=2026-12-09T12%3A00%3A00Z"
    );
  });

  it("focuses share menu on ballot across women reps except results", () => {
    expect(nationalShareFocus("/women-representatives")).toBe("ballot");
    expect(nationalShareFocus("/women-representatives/about")).toBe("ballot");
    expect(nationalShareFocus("/women-representatives/nairobi")).toBe("ballot");
    expect(nationalShareFocus("/women-representatives/poll")).toBe("ballot");
    expect(nationalShareFocus(`/polls/${nationalPollSlug()}`)).toBe("ballot");
    expect(nationalShareFocus("/women-representatives/results")).toBe("rankings");
    expect(nationalShareFocus("/")).toBe("page");
  });
});