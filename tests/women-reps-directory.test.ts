import { describe, expect, it } from "vitest";
import { assertFortySevenCounties, isValidCountyCode, representativeIdForCounty } from "@/lib/county-codes";
import { womenRepByCountyCode, womenRepBySlug, womenRepEntries } from "@/lib/women-reps-directory";

describe("women-reps directory", () => {
  it("has exactly 47 unique county codes", () => {
    assertFortySevenCounties();
    expect(womenRepEntries()).toHaveLength(47);
  });

  it("associates Migori with code 044", () => {
    const migori = womenRepByCountyCode("044");
    expect(migori?.county).toBe("Migori");
    expect(migori?.slug).toBe("migori");
  });

  it("resolves Nairobi Passaris", () => {
    const nairobi = womenRepBySlug("nairobi");
    expect(nairobi?.displayName).toBe("Esther Passaris");
    expect(representativeIdForCounty("047")).toBe(nairobi?.repId);
  });

  it("validates county codes", () => {
    expect(isValidCountyCode("047")).toBe(true);
    expect(isValidCountyCode("048")).toBe(false);
  });
});