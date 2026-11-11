import { describe, it, expect } from "vitest";
import { suppressSmallCell } from "../lib/aggregates";
import { submissionBodySchema, registrationSchema } from "../lib/validation";
import { assertExportSafe, assertExportSafeDto, buildPublicExport, toCsv } from "../lib/exports";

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
    browserSignal: { uaFamily: "chrome", screenClass: "small", timezone: "Africa/Nairobi", language: "en" },
  };
  it("rejects malformed browser signal (never stored raw)", () => {
    const r = submissionBodySchema.safeParse({ ...base, browserSignal: { uaFamily: "x".repeat(500), screenClass: "huge", timezone: "t", language: "en" }, answers: [] });
    expect(r.success).toBe(false);
  });
  it("rejects forged question ids only at service layer — schema accepts shape", () => {
    const r = submissionBodySchema.safeParse({
      ...base,
      answers: [{ questionId: "00000000-0000-4000-8000-000000000000", ratingValue: 3 }],
    });
    expect(r.success).toBe(true); // shape ok; unknown question rejected by submitPollAtomic against DB
  });
  it("does not accept voterUuid in the public body", () => {
    const r = submissionBodySchema.safeParse({
      ...base,
      voterUuid: "aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa",
      answers: [{ questionId: "a0000000-0000-4000-8000-000000000003", ratingValue: 3 }],
    });
    expect(r.success).toBe(false);
  });
  it("enforces 500-char open-text limit", () => {
    const r = submissionBodySchema.safeParse({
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
  it("assertExportSafeDto throws on identity-shaped keys", () => {
    expect(() => assertExportSafeDto({ voter_id: "x" })).toThrow();
    expect(() => assertExportSafeDto({ ip_digest: "x" })).toThrow();
    expect(() => assertExportSafeDto({ first_name: "x" })).toThrow();
    expect(() => assertExportSafeDto({ browser_digest: "x" })).toThrow();
  });
  it("assertExportSafe throws only on digest-shaped values, not English words", () => {
    const hex64 = "a".repeat(64);
    expect(() => assertExportSafe(hex64)).toThrow();
    expect(() => assertExportSafe("Security is a priority")).not.toThrow();
    expect(() => assertExportSafe("Are you a registered voter?")).not.toThrow();
  });
  it("buildPublicExport tolerates real poll prose (Security label, voter question)", () => {
    const agg = {
      pollId: "44444444-4444-4444-8444-444444444444",
      acceptedCount: 25,
      choiceCounts: [],
      ratingCounts: [],
      demographicBreakdown: [],
      themes: [],
    };
    expect(() =>
      buildPublicExport(agg, {
        title: "What should Nairobi prioritise?",
        methodology: "M",
        questions: [
          {
            id: "d0000000-0000-4000-8000-000000000001",
            prompt: "Are you a registered voter?",
            options: [{ id: "o1", label: "Security" }],
          },
        ],
      })
    ).not.toThrow();
  });
  it("buildPublicExport distinguishes zero from suppressed", () => {
    const exp = buildPublicExport(
      {
        pollId: "p",
        acceptedCount: 25,
        choiceCounts: [
          { questionId: "q1", optionId: "o1", n: 15, suppressed: 15 },
          { questionId: "q1", optionId: "o2", n: 5, suppressed: null },
        ],
        ratingCounts: [],
        demographicBreakdown: [],
        themes: [],
      },
      {
        title: "T",
        methodology: "M",
        questions: [
          {
            id: "q1",
            prompt: "Pick one",
            options: [
              { id: "o1", label: "A" },
              { id: "o2", label: "B" },
              { id: "o3", label: "C" },
            ],
          },
        ],
      }
    );
    const opts = exp.choiceDistributions[0].options;
    expect(opts[0].count).toBe(15);
    expect(opts[1].count).toBeNull();
    expect(opts[2].count).toBe(0);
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
