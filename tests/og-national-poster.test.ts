import { describe, expect, it } from "vitest";
import { OG_SHARE_HEIGHT, OG_SHARE_LEADER_COUNT, OG_SHARE_WIDTH, posterDimensions } from "@/lib/og-national-poster";

describe("national ranking graphics", () => {
  it("fits any number of ranked counties on the poster", () => {
    const empty = posterDimensions(0);
    const two = posterDimensions(2);
    const four = posterDimensions(4);
    const fortySeven = posterDimensions(47);
    expect(empty).toEqual(two);
    expect(fortySeven.width).toBeGreaterThanOrEqual(1080);
    expect(posterDimensions(47)).toEqual(posterDimensions(48));
    expect(fortySeven.height - four.height).toBe(22 * (four.height - two.height));
  });

  it("keeps the landscape share preview at 1200 × 630 with three leaders", () => {
    expect([OG_SHARE_WIDTH, OG_SHARE_HEIGHT, OG_SHARE_LEADER_COUNT]).toEqual([1200, 630, 3]);
  });

  it("uses a 9:16 canvas for the WhatsApp Status poster", () => {
    expect(posterDimensions(10, "top10")).toEqual({ width: 1080, height: 1920 });
    expect(posterDimensions(3, "top10")).toEqual({ width: 1080, height: 1920 });
  });
});
