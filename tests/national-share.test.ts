import { describe, expect, it } from "vitest";
import type { NationalAggregatePayload } from "@/lib/national-aggregates";
import {
  NATIONAL_BALLOT_ENTRY_PATH,
  nationalBallotUrl,
  nationalRankingsOgImageUrl,
  nationalRankingsPreviewVersion,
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
      "https://www.sautimtaani.site/api/og/national-rankings"
    );
    expect(nationalRankingsOgImageUrl("https://www.sautimtaani.site", "2026-12-09T12:00:00Z")).toBe(
      "https://www.sautimtaani.site/api/og/national-rankings?v=2026-12-09T12%3A00%3A00Z"
    );
  });

  it("shares the current profile and directs the rankings and ballot to their respective pages", () => {
    expect(nationalShareFocus("/women-representatives")).toBe("ballot");
    expect(nationalShareFocus("/women-representatives/about")).toBe("ballot");
    expect(nationalShareFocus("/women-representatives/nairobi")).toBe("page");
    expect(nationalShareFocus("/women-representatives/poll")).toBe("ballot");
    expect(nationalShareFocus(`/polls/${nationalPollSlug()}`)).toBe("ballot");
    expect(nationalShareFocus("/women-representatives/results")).toBe("rankings");
    expect(nationalShareFocus("/")).toBe("page");
  });

  it("only changes the preview version when the shared data changes", async () => {
    const aggregate: NationalAggregatePayload = {
      pollId: "poll",
      acceptedCount: 4,
      participatingCounties: 1,
      eligiblePublishedCounties: 1,
      assessmentTerm: "2022–2027",
      updatedAt: "2026-12-09T12:00:00Z",
      rows: [],
    };
    const version = await nationalRankingsPreviewVersion(aggregate);
    expect(await nationalRankingsPreviewVersion({ ...aggregate, updatedAt: "2026-12-09T12:00:01Z" })).toBe(version);
    expect(await nationalRankingsPreviewVersion({ ...aggregate, acceptedCount: 5 })).not.toBe(version);
  });
});
