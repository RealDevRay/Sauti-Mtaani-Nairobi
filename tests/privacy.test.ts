import { describe, it, expect } from "vitest";
import { suppressSmallCell } from "../lib/aggregates";
import { submissionSchema, registrationSchema } from "../lib/validation";
import { assertExportSafe, buildPublicExport, toCsv } from "../lib/exports";

describe("small-cell suppression boundary (spec §15)", () => {
  it("suppresses 9", () => {
    expect(suppressSmallCell(9, 10)).toBeNull();
  });
  it("shows 10", () => {
    expect(suppressSmallCell(10, 10)).toBe(10);
  });
  it("shows 11", () => {
    expect(suppressSmallCell(11, 10)).toBe(11);
  });
});

describe("submission validation", () => {
  const base = {
    pollId: "11111111-1111-4111-8111-111111111111",
    voterUuid: "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",
    browserSignal: { uaFamily: "chrome", screenClass: "small", timezone: "Africa/Nairobi", language: "en" },
  };
  it("rejects malformed browser signal (never stored raw)", () => {
    const r = submissionSchema.safeParse({ ...base, browserSignal: { uaFamily: "x".repeat(500), screenClass: "huge", timezone: "t", language: "en" }, answers: [] });
    expect(r.success).toBe(false);
  });
  it("rejects forged question ids only at service layer — schema accepts shape", () => {
    const r = submissionSchema.safeParse({
      ...base,
      answers: [{ questionId: "00000000-0000-4000-8000-000000000000", ratingValue: 3 }],
    });
    expect(r.success).toBe(true); // shape ok; unknown question rejected by submitPollAtomic against DB
  });
  it("enforces 500-char open-text limit", () => {
    const r = submissionSchema.safeParse({
      ...base,
      answers: [{ questionId: "a0000000-0000-4000-8000-000000000003", textValue: "x".repeat(501) }],
    });
    expect(r.success).toBe(false);
  });
  it("rejects invalid ward-less registration", () => {
    const r = registrationSchema.safeParse({ wardSlug: "", ageBand: "18–24", gender: "Female" });
    expect(r.success).toBe(false);
  });
  it("rejects surname-like injection in firstName", () => {
    const r = registrationSchema.safeParse({ wardSlug: "kangemi", ageBand: "18–24", gender: "Female", firstName: "Doe123" });
    expect(r.success).toBe(false);
  });
});

describe("exports never contain forbidden fields (spec §19)", () => {
  it("assertExportSafe throws on identity/security patterns", () => {
    expect(() => assertExportSafe(JSON.stringify({ voter_id: "x" }))).toThrow();
    expect(() => assertExportSafe(JSON.stringify({ ip_digest: "x" }))).toThrow();
    expect(() => assertExportSafe(JSON.stringify({ first_name: "x" }))).toThrow();
    expect(() => assertExportSafe(JSON.stringify({ browser_digest: "x" }))).toThrow();
  });
  it("buildPublicExport output passes the assertion", () => {
    const exp = buildPublicExport(
      { pollId: "p", acceptedCount: 25, choiceCounts: [], ratingCounts: [], demographicBreakdown: [], themes: [] },
      { title: "T", methodology: "M", questions: [] }
    );
    expect(() => assertExportSafe(JSON.stringify(exp))).not.toThrow();
    expect(JSON.stringify(exp)).not.toMatch(/voter|digest|first_name/i);
  });
  it("public JSON and CSV outputs exclude every forbidden identity field (spec §22)", () => {
    const forbidden = ["first_name", "voter_id", "ip_digest", "browser_digest", "consent_timestamp"];
    const exp = buildPublicExport(
      {
        pollId: "p",
        acceptedCount: 42,
        choiceCounts: [],
        ratingCounts: [],
        demographicBreakdown: [{ dimension: "ward", key: "kangemi", n: 42 }],
        themes: [{ slug: "water", displayName: "Water", n: 15 }],
      },
      { title: "T", methodology: "M", questions: [] }
    );
    const json = JSON.stringify(exp);
    const csv = toCsv(exp);
    for (const f of forbidden) {
      expect(json.toLowerCase()).not.toContain(f);
      expect(csv.toLowerCase()).not.toContain(f);
    }
  });
});
