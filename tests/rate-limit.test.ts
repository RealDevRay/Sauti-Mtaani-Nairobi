import { describe, it, expect } from "vitest";
import { parseRateLimitReserve, retryAfterHeader, RATE_LIMIT_DEFAULTS } from "../lib/rate-limit";

describe("rate limit helpers", () => {
  it("clamps Retry-After to a safe range", () => {
    expect(retryAfterHeader(0)["Retry-After"]).toBe("1");
    expect(retryAfterHeader(45.2)["Retry-After"]).toBe("46");
    expect(retryAfterHeader(999999)["Retry-After"]).toBe("86400");
  });

  it("parses reserve_rate_limit jsonb object and string payloads", () => {
    expect(parseRateLimitReserve({ allowed: true, retry_after: null })).toEqual({
      allowed: true,
      retryAfter: null,
    });
    expect(parseRateLimitReserve('{"allowed":false,"retry_after":90}')).toEqual({
      allowed: false,
      retryAfter: 90,
    });
  });

  it("lanes use distinct windows", () => {
    expect(RATE_LIMIT_DEFAULTS.submission.windowSeconds).toBe(3600);
    expect(RATE_LIMIT_DEFAULTS.assist.windowSeconds).toBe(600);
    expect(RATE_LIMIT_DEFAULTS.registration.defaultMax).toBeLessThan(RATE_LIMIT_DEFAULTS.submission.defaultMax);
  });
});

/**
 * Concurrency shape: parallel callers must each invoke reserve before success.
 * This mock simulates the DB advisory-lock behaviour (serial increments).
 */
describe("atomic reservation semantics (mocked)", () => {
  it("parallel attempts cannot all pass a max=3 gate", async () => {
    let count = 0;
    const lock: Promise<void> = Promise.resolve();
    let chain = lock;

    async function reserveMock(): Promise<{ allowed: boolean }> {
      const prev = chain;
      let release!: () => void;
      chain = new Promise((r) => {
        release = r;
      });
      await prev;
      try {
        if (count >= 3) return { allowed: false };
        count += 1;
        return { allowed: true };
      } finally {
        release();
      }
    }

    const results = await Promise.all(Array.from({ length: 10 }, () => reserveMock()));
    const allowed = results.filter((r) => r.allowed).length;
    expect(allowed).toBe(3);
  });
});
