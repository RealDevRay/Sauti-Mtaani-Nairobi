import { describe, expect, it } from "vitest";
import {
  computeCountyApproval,
  formatApprovalPct,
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

  it("uses dense ranks and county code tie-break order", () => {
    const rows = [
      computeCountyApproval(
        {
          countyCode: "002",
          accepted: 100,
          excellent: 50,
          good: 50,
          fair: 0,
          poor: 0,
          very_poor: 0,
          insufficient: 0,
        },
        100
      ),
      computeCountyApproval(
        {
          countyCode: "001",
          accepted: 100,
          excellent: 50,
          good: 50,
          fair: 0,
          poor: 0,
          very_poor: 0,
          insufficient: 0,
        },
        100
      ),
    ];
    const ranked = rankEligibleCounties(rows);
    const a = ranked.find((r) => r.countyCode === "001");
    const b = ranked.find((r) => r.countyCode === "002");
    expect(a?.rank).toBe(1);
    expect(b?.rank).toBe(1);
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