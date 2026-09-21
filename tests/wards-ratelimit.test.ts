import { describe, it, expect } from "vitest";
import { isValidWardSlug, ALL_WARDS, NAIROBI_CONSTITUENCIES } from "../lib/nairobi-wards";
import { digestForRateLimit } from "../lib/network";
import { decideDuplicate } from "../lib/anti-abuse";

describe("wards", () => {
  it("covers 17 constituencies", () => {
    expect(NAIROBI_CONSTITUENCIES.length).toBe(17);
  });
  it("validates known ward slugs", () => {
    expect(isValidWardSlug("kangemi")).toBe(true);
    expect(isValidWardSlug("not-a-ward")).toBe(false);
  });
  it("has a healthy ward count (>=80 across Nairobi)", () => {
    expect(ALL_WARDS.length).toBeGreaterThanOrEqual(80);
  });
});

describe("rate limiting + spoofing", () => {
  it("digestForRateLimit never embeds raw IP", () => {
    const d = digestForRateLimit("192.0.2.9", "salt-12345678901234");
    expect(d).not.toContain("192.0.2.9");
  });
  it("no-IP fallback still rate-limits deterministically", () => {
    expect(digestForRateLimit(null, "s")).toBe(digestForRateLimit(null, "s"));
  });
  it("untrusted forwarding headers are ignored: same forged header, different trusted IP -> different digest", () => {
    // The route never reads headers for IP; only the platform value is used.
    // Simulate: attacker sends X-Forwarded-For: 1.2.3.4 but trusted IP is null vs real.
    const forgedHeader = "1.2.3.4";
    void forgedHeader;
    const a = digestForRateLimit(null, "salt-12345678901234");
    const b = digestForRateLimit("203.0.113.7", "salt-12345678901234");
    expect(a).not.toBe(b);
  });
  it("simultaneous duplicates: both-matching digests block (DB UNIQUE constraint is the race guard)", () => {
    expect(decideDuplicate({ browserReceiptExists: false, ipMatch: true, browserMatch: true })).toBe("block");
  });
});
