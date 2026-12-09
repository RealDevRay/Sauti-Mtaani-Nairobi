import { describe, expect, it } from "vitest";
import { assertFortySevenCounties, isValidCountyCode, representativeIdForCounty } from "@/lib/county-codes";
import { womenRepByCountyCode, womenRepBySlug, womenRepEntries, womenRepParliamentUrl, womenRepProfilePath } from "@/lib/women-reps-directory";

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

  it("provides a distinct official profile for every county route", () => {
    const entries = womenRepEntries();
    expect(new Set(entries.map(womenRepParliamentUrl)).size).toBe(47);
    for (const entry of entries) {
      expect(womenRepParliamentUrl(entry)).toMatch(/^https:\/\/www\.parliament\.go\.ke\/the-national-assembly\/hon-/);
      expect(womenRepProfilePath(entry.slug)).toBe(`/women-representatives/${entry.slug}`);
      expect(womenRepBySlug(entry.slug)).toBe(entry);
    }
  });
});
