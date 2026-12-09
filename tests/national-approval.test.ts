import { describe, expect, it } from "vitest";
import {
  computeCountyApproval,
  formatApprovalPct,
  orderRankedCounties,
  rankEligibleCounties,
} from "@/lib/national-approval";
import { ratingKeyFromOptionId } from "@/lib/national-approval";
import { NATIONAL_RATING_OPTION_IDS } from "@/lib/national-constants";

describe("national-approval", () => {
  it("maps option ids to rating keys", () => {
    expect(ratingKeyFromOptionId(NATIONAL_RATING_OPTION_IDS.excellent)).toBe("excellent");
    expect(ratingKeyFromOptionId(NATIONAL_RATING_OPTION_IDS.insufficient)).toBe("insufficient");
  });

  it("excludes insufficient from substantive denominator", () => {
    const result = computeCountyApproval(
      {
        countyCode: "029",
        accepted: 10,
        excellent: 40,
        good: 30,
        fair: 10,
        poor: 10,
        very_poor: 10,
        insufficient: 50,
      },
      100
    );
    expect(result.substantive).toBe(100);
    expect(result.positiveApprovalPct).toBeCloseTo(70, 5);
    expect(result.rankEligible).toBe(true);
  });

  it("does not assign zero approval when no substantive ratings", () => {
    const result = computeCountyApproval(
      {
        countyCode: "001",
        accepted: 2,
        excellent: 0,
        good: 0,
        fair: 0,
        poor: 0,
        very_poor: 0,
        insufficient: 2,
      },
      100
    );
    expect(result.positiveApprovalPct).toBeNull();
    expect(result.rankEligible).toBe(false);
  });

  it("orders by approval rank, then rating count and county code within a tie", () => {
    const counts = [
      ["003", 2, 3],
      ["022", 7, 11],
      ["001", 2, 3],
      ["035", 8, 12],
      ["025", 7, 10],
      ["004", 0, 0],
    ] as const;
    const rows = counts.map(([countyCode, positive, substantive]) =>
      computeCountyApproval({
        countyCode,
        accepted: substantive,
        excellent: positive,
        good: 0,
        fair: substantive - positive,
        poor: 0,
        very_poor: 0,
        insufficient: 0,
      }, 1)
    );
    const ordered = orderRankedCounties(rankEligibleCounties(rows));
    expect(ordered.map(({ countyCode, rank }) => [countyCode, rank])).toEqual([
      ["025", 1],
      ["035", 2],
      ["001", 2],
      ["003", 2],
      ["022", 3],
    ]);
  });

  it("formats approval to one decimal", () => {
    expect(formatApprovalPct(66.666)).toBe("66.7%");
    expect(formatApprovalPct(null)).toBe("—");
  });

  it("matches launch seed style positive approval (excellent + good) / substantive", () => {
    const result = computeCountyApproval(
      {
        countyCode: "047",
        accepted: 41,
        excellent: 30,
        good: 9,
        fair: 1,
        poor: 1,
        very_poor: 0,
        insufficient: 0,
      },
      1
    );
    expect(result.substantive).toBe(41);
    expect(result.positiveApprovalPct).toBeCloseTo((39 / 41) * 100, 5);
    expect(formatApprovalPct(result.positiveApprovalPct)).toBe("95.1%");
  });
});
