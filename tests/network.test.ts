import { describe, it, expect } from "vitest";
import { extractTrustedClientIp, digestForRateLimit } from "../lib/network";

function headersOf(obj: Record<string, string>): Headers {
  const h = new Headers();
  for (const [k, v] of Object.entries(obj)) h.set(k, v);
  return h;
}

describe("extractTrustedClientIp (platform edge boundary, spec §6)", () => {
  it("ignores all headers outside the Netlify runtime (local dev)", () => {
    const h = headersOf({
      "x-nf-client-connection-ip": "203.0.113.7",
      "x-forwarded-for": "1.2.3.4",
    });
    expect(extractTrustedClientIp(h, {})).toBeNull();
    expect(extractTrustedClientIp(h, { NETLIFY: "false" })).toBeNull();
  });

  it("trusts the Netlify edge header only inside the Netlify runtime", () => {
    const h = headersOf({ "x-nf-client-connection-ip": "203.0.113.7" });
    expect(extractTrustedClientIp(h, { NETLIFY: "true" })).toBe("203.0.113.7");
  });

  it("never reads X-Forwarded-For even on Netlify", () => {
    const h = headersOf({ "x-forwarded-for": "1.2.3.4" });
    expect(extractTrustedClientIp(h, { NETLIFY: "true" })).toBeNull();
  });

  it("rejects malformed values and normalizes IPv4-mapped IPv6", () => {
    expect(
      extractTrustedClientIp(
        headersOf({ "x-nf-client-connection-ip": "not an ip!!!" }),
        { NETLIFY: "true" }
      )
    ).toBeNull();
    expect(
      extractTrustedClientIp(
        headersOf({ "x-nf-client-connection-ip": "::ffff:192.0.2.1" }),
        { NETLIFY: "true" }
      )
    ).toBe("192.0.2.1");
  });

  it("trusts Vercel x-real-ip only inside the Vercel runtime", () => {
    const h = headersOf({ "x-real-ip": "203.0.113.7" });
    expect(extractTrustedClientIp(h, {})).toBeNull();
    expect(extractTrustedClientIp(h, { VERCEL: "1" })).toBe("203.0.113.7");
    expect(extractTrustedClientIp(headersOf({ "x-forwarded-for": "1.2.3.4" }), { VERCEL: "1" })).toBeNull();
  });

  it("forwarding-header spoofing cannot influence the digest off-platform", () => {
    const spoofed = headersOf({
      "x-forwarded-for": "1.2.3.4",
      "x-nf-client-connection-ip": "1.2.3.4",
    });
    const ip = extractTrustedClientIp(spoofed, {}); // local: untrusted
    expect(ip).toBeNull();
    expect(digestForRateLimit(ip, "salt-12345678901234")).toBe(
      digestForRateLimit(null, "salt-12345678901234")
    );
  });
});
