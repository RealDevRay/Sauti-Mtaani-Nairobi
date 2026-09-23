import { describe, it, expect, vi, beforeEach } from "vitest";

/**
 * Probability scores + poll selection for the combined report.
 *
 * The honesty contract under test: probabilities are Laplace-smoothed shares
 * of *published* votes (never certainty at small n), suppressed cells are
 * excluded rather than zero-filled, and the report selection can never pull
 * in a poll the admin did not choose.
 */
import { laplaceProbability, confidenceFor, buildProbabilities } from "../lib/reports/outlook";
import { buildCombinedReportData } from "../lib/reports/report-data";
import type { CombinedReportData } from "../lib/reports/report-data";

vi.mock("../lib/threshold", () => ({
  getStaffThreshold: vi.fn(async () => ({ valueOf: (): number => 1 })),
}));

vi.mock("../lib/polls", () => ({
  listPolls: vi.fn(async () => [
    {
      id: "55555555-5555-4555-8555-555555555555",
      title: "Woman Rep 2027 Survey",
      description: "",
      intro: "",
      status: "live",
      isPerennial: false,
      questions: [
        {
          id: "q-race",
          type: "single_choice",
          prompt: "Who would you vote for?",
          isRequired: true,
          displayOrder: 0,
          maxChoices: null,
          allowOther: false,
          options: [
            { id: "o-a", label: "A", displayOrder: 0 },
            { id: "o-b", label: "B", displayOrder: 1 },
            { id: "o-c", label: "C", displayOrder: 2 },
          ],
        },
      ],
    },
    {
      id: "11111111-1111-4111-8111-111111111111",
      title: "Performance poll",
      description: "",
      intro: "",
      status: "live",
      isPerennial: false,
      questions: [],
    },
  ]),
}));

vi.mock("../lib/aggregates", () => ({
  getPublicAggregate: vi.fn(async (pollId: string) => {
    if (pollId === "11111111-1111-4111-8111-111111111111") {
      // Live poll with no questions yet: an empty aggregate is still an aggregate.
      return { pollId, acceptedCount: 0, choiceCounts: [], ratingCounts: [], demographicBreakdown: [], themes: [] };
    }
    if (pollId !== "55555555-5555-4555-8555-555555555555") return null;
    return {
      pollId,
      acceptedCount: 40,
      choiceCounts: [
        { questionId: "q-race", optionId: "o-a", n: 22, suppressed: 22 },
        { questionId: "q-race", optionId: "o-b", n: 18, suppressed: 18 },
        // o-c: absent row = true zero
      ],
      ratingCounts: [],
      demographicBreakdown: [],
      themes: [],
    };
  }),
}));

beforeEach(() => {
  vi.clearAllMocks();
});

function sampleData(): CombinedReportData {
  return {
    generatedAt: new Date().toISOString(),
    suppressionThreshold: 1,
    controllerName: "Test",
    methodology: "m",
    totals: { polls: 1, acceptedResponses: 40 },
    polls: [
      {
        pollId: "55555555-5555-4555-8555-555555555555",
        title: "Woman Rep 2027 Survey",
        status: "live",
        isNgaaf: false,
        acceptedCount: 40,
        questions: [
          {
            questionId: "q-race",
            prompt: "Who would you vote for?",
            type: "single_choice",
            choices: [
              { label: "A", count: 22 },
              { label: "B", count: 18 },
              { label: "C", count: 0 },
            ],
            ratings: [],
          },
        ],
        demographics: [],
        themes: [],
      },
    ],
  };
}

describe("laplaceProbability + confidenceFor", () => {
  it("converges to the raw share at large n", () => {
    // (22+1)/(40+3) = 53.5% — close to the raw 55%, never overconfident.
    expect(laplaceProbability(22, 40, 3)).toBe(53);
  });

  it("pulls toward 1/options at small n (a 1-vote lead is not certainty)", () => {
    // 1 vote out of 1 across 7 options: raw 100%, smoothed 25%.
    expect(laplaceProbability(1, 1, 7)).toBe(25);
    // Zero votes anywhere = the uniform prior (1/options), never a fake 0%.
    expect(laplaceProbability(0, 0, 7)).toBe(14);
  });

  it("bands confidence on published vote count", () => {
    expect(confidenceFor(0)).toBe("low");
    expect(confidenceFor(9)).toBe("low");
    expect(confidenceFor(10)).toBe("moderate");
    expect(confidenceFor(39)).toBe("moderate");
    expect(confidenceFor(40)).toBe("high");
  });
});

describe("buildProbabilities", () => {
  it("ranks rows, finds the leader with margin, and treats 0 as a real zero", () => {
    const report = buildProbabilities(sampleData());
    expect(report.entries).toHaveLength(1);
    const e = report.entries[0]!;
    expect(e.leader).toBe("A");
    expect(e.margin).toBe(4);
    expect(e.totalVotes).toBe(40);
    expect(e.confidence).toBe("high");
    // Row order follows the input (report tables keep ballot order);
    // the probability column is what carries the ranking.
    expect(e.rows.map((r) => r.label)).toEqual(["A", "B", "C"]);
    expect(e.rows[2]).toMatchObject({ label: "C", count: 0, share: 0 });
    expect(report.headline?.leader).toBe("A");
  });

  it("excludes suppressed cells from the denominator instead of zero-filling", () => {
    const data = sampleData();
    data.polls[0]!.questions[0]!.choices = [
      { label: "A", count: 7 },
      { label: "Hidden", count: null },
      { label: "B", count: 3 },
    ];
    const report = buildProbabilities(data);
    const e = report.entries[0]!;
    expect(e.totalVotes).toBe(10);
    // Denominator is 10 published votes, not 10 + a zero-filled cell.
    expect(e.rows.find((r) => r.label === "A")!.share).toBe(70);
    expect(e.rows.find((r) => r.label === "Hidden")!.count).toBeNull();
  });

  it("returns no entries when every cell is suppressed, and no headline", () => {
    const data = sampleData();
    data.polls[0]!.questions[0]!.choices = [{ label: "A", count: null }];
    const report = buildProbabilities(data);
    expect(report.entries).toEqual([]);
    expect(report.headline).toBeNull();
  });

  it("picks the single-choice question with the most votes as the headline race", () => {
    const data = sampleData();
    data.polls.push({
      ...data.polls[0]!,
      pollId: "11111111-1111-4111-8111-111111111111",
      title: "Other poll",
      acceptedCount: 5,
      questions: [
        {
          questionId: "q-small",
          prompt: "Smaller race",
          type: "single_choice",
          choices: [
            { label: "X", count: 4 },
            { label: "Y", count: 1 },
          ],
          ratings: [],
        },
      ],
    });
    const report = buildProbabilities(data);
    expect(report.headline?.prompt).toBe("Who would you vote for?");
    expect(report.entries).toHaveLength(2);
  });
});

describe("buildCombinedReportData poll selection", () => {
  it("includes only the chosen polls and reflects that in totals", async () => {
    const data = await buildCombinedReportData(1, ["55555555-5555-4555-8555-555555555555"]);
    expect(data.polls.map((p) => p.title)).toEqual(["Woman Rep 2027 Survey"]);
    expect(data.totals.polls).toBe(1);
    expect(data.totals.acceptedResponses).toBe(40);
  });

  it("with no filter, includes every live/closed poll", async () => {
    const data = await buildCombinedReportData(1);
    expect(data.totals.polls).toBe(2);
  });

  it("unknown ids in the filter match nothing (no injection of other rows)", async () => {
    const data = await buildCombinedReportData(1, ["99999999-9999-4999-8999-999999999999"]);
    expect(data.polls).toEqual([]);
    expect(data.totals.polls).toBe(0);
  });
});
