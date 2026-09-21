import { describe, it, expect } from "vitest";
import {
  decideDuplicate,
  normalizeIp,
  ipDigest,
  browserDigest,
  normalizeBrowserSignal,
  uaFamilyOf,
  screenClassOf,
} from "../lib/anti-abuse";

describe("duplicate decision matrix (spec §7)", () => {
  it("blocks when browser receipt exists", () => {
    expect(decideDuplicate({ browserReceiptExists: true, ipMatch: false, browserMatch: false })).toBe("block");
  });
  it("blocks storage-cleared retry when browser digest matches", () => {
    expect(decideDuplicate({ browserReceiptExists: false, ipMatch: false, browserMatch: true })).toBe("block");
  });
  it("allows IP-only match with different browser digest but flags shared network", () => {
    expect(decideDuplicate({ browserReceiptExists: false, ipMatch: true, browserMatch: false })).toBe("allow_flag_shared");
  });
  it("blocks matching IP + matching browser digest", () => {
    expect(decideDuplicate({ browserReceiptExists: false, ipMatch: true, browserMatch: true })).toBe("block");
  });
  it("allows when neither matches", () => {
    expect(decideDuplicate({ browserReceiptExists: false, ipMatch: false, browserMatch: false })).toBe("allow");
  });
});

describe("network digest", () => {
  it("normalizes IPv4-mapped IPv6", () => {
    expect(normalizeIp("::ffff:192.0.2.1")).toBe("192.0.2.1");
  });
  it("produces salted digest, never containing raw IP", () => {
    const d = ipDigest("192.0.2.1", "test-salt-12345678");
    expect(d).not.toContain("192.0.2.1");
    expect(d).toMatch(/^[0-9a-f]{64}$/);
  });
  it("browser digest is coarse and salted", () => {
    const d = browserDigest({ uaFamily: "chrome", screenClass: "small", timezone: "Africa/Nairobi", language: "en" }, "fp-salt-12345678");
    expect(d).toMatch(/^[0-9a-f]{64}$/);
    expect(normalizeBrowserSignal({ uaFamily: " Chrome ", screenClass: "small", timezone: "Africa/Nairobi", language: "en-US" })).toBe("chrome|small|Africa/Nairobi|en-us");
  });
  it("ua family is coarse (no versions)", () => {
    expect(uaFamilyOf("Mozilla/5.0 Chrome/120.0 Safari/537.36")).toBe("chrome");
    expect(uaFamilyOf("Firefox/121.0")).toBe("firefox");
  });
  it("screen class buckets coarsely", () => {
    expect(screenClassOf(360)).toBe("small");
    expect(screenClassOf(1024)).toBe("medium");
    expect(screenClassOf(1920)).toBe("large");
    expect(screenClassOf(NaN)).toBe("unknown");
  });
});
