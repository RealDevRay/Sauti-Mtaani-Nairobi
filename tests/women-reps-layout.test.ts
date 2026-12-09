import { describe, expect, it } from "vitest";
import { shouldShowWomenRepsSectionHeader } from "@/lib/women-reps-layout";

describe("shouldShowWomenRepsSectionHeader", () => {
  it("shows on hub only among women-reps routes with a dedicated page title", () => {
    expect(shouldShowWomenRepsSectionHeader("/women-representatives")).toBe(true);
    expect(shouldShowWomenRepsSectionHeader("/women-representatives/results")).toBe(false);
    expect(shouldShowWomenRepsSectionHeader("/women-representatives/poll")).toBe(false);
    expect(shouldShowWomenRepsSectionHeader("/women-representatives/about")).toBe(false);
    expect(shouldShowWomenRepsSectionHeader("/women-representatives/nairobi")).toBe(false);
  });
});
