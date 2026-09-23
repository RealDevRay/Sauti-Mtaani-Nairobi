import { describe, it, expect } from "vitest";
import { SEED_POLLS } from "../lib/polls";
import { DEFAULT_PUBLIC_THRESHOLD, DEFAULT_STAFF_THRESHOLD } from "../lib/threshold";
import { buildFallbackSummary } from "../lib/ai/combined-summary";
import type { CombinedReportData } from "../lib/reports/report-data";

function singleVoteData(): CombinedReportData {
  return {
    generatedAt: new Date().toISOString(),
    suppressionThreshold: 1,
    controllerName: "Office",
    methodology: "Self-selected sample.",
    totals: { polls: 1, acceptedResponses: 1 },
    polls: [
      {
        pollId: "55555555-5555-4555-8555-555555555555",
        title: "Nairobi Woman Representative 2027 Survey",
        status: "live",
        isNgaaf: false,
        acceptedCount: 1,
        questions: [
          {
            questionId: "e0000000-0000-4000-8000-000000000001",
            prompt: "If elections were held today, who would you vote for as Nairobi Woman Representative?",
            type: "single_choice",
            choices: [
              { label: "Esther Passaris — ODM", count: 1 },
              { label: "Chibeka Matara — KANU", count: 0 },
              { label: "Faith Nguthu — UDA", count: 0 },
              { label: "Millicent Omanga — DCP", count: 0 },
              { label: "Crystal Asige — Linda Mwananchi", count: 0 },
              { label: "Karen Nyamu — UDA", count: 0 },
              { label: "Tabitha Mutinda — Wiper", count: 0 },
            ],
            ratings: [],
          },
        ],
        demographics: [{ dimension: "constituency", key: "westlands", count: 1 }],
        themes: [],
      },
    ],
  };
}

describe("first-vote-visible tallies", () => {
  it("both tiers publish from the first vote (threshold 1)", () => {
    expect(DEFAULT_PUBLIC_THRESHOLD).toBe(1);
    expect(DEFAULT_STAFF_THRESHOLD).toBe(1);
  });

  it("2027 ranking poll ships in the fallback list with all 7 contenders", () => {
    const poll = SEED_POLLS.find((p) => p.id === "55555555-5555-4555-8555-555555555555");
    expect(poll).toBeDefined();
    expect(poll?.status).toBe("live");
    expect(poll?.questions).toHaveLength(1);
    expect(poll?.questions[0].type).toBe("single_choice");
    expect(poll?.questions[0].options).toHaveLength(7);
    expect(poll?.questions[0].options.map((o) => o.label)).toContain("Esther Passaris — ODM");
  });

  it("a single vote produces a meaningful report with ranking + caveat", () => {
    const summary = buildFallbackSummary(singleVoteData());
    // Leader with exact count and share.
    expect(summary).toContain("Esther Passaris — ODM — 1 votes (100%)");
    // Full ranking, not just the leader.
    expect(summary).toContain("2. Chibeka Matara — KANU");
    // Zero-vote contenders still named (never hidden).
    expect(summary).toContain("Tabitha Mutinda — Wiper");
    // Honest provisional caveat, plus methodology.
    expect(summary).toContain("provisional");
    expect(summary).toContain("self-selected");
  });
});
