import { describe, expect, it } from "vitest";
import { formatCountyWithCode } from "@/lib/county-display";

describe("formatCountyWithCode", () => {
  it("formats three-digit codes with middle dot", () => {
    expect(formatCountyWithCode("047", "Nairobi")).toBe("047 · Nairobi");
  });

  it("falls back to county name without code", () => {
    expect(formatCountyWithCode(undefined, "Nairobi")).toBe("Nairobi");
    expect(formatCountyWithCode("48", "Invalid")).toBe("Invalid");
  });
});