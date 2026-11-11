import { describe, it, expect } from "vitest";
import { uaFamilyOf as serverUa } from "../lib/anti-abuse";
import { uaFamilyOf as clientUa } from "../lib/browser-client";
import { ALL_WARDS, getWardInfo, NAIROBI_CONSTITUENCIES } from "../lib/nairobi-wards";
import { searchWards, groupByConstituency, findWard } from "../lib/ward-search";
import { buildAnswers } from "../lib/poll-form-logic";
import { buildExplainerFallback, buildExplainerPrompt } from "../lib/ai/results-explainer";
import { buildOutlook, buildRuleRecommendations, outlookScore } from "../lib/reports/outlook";

const SAMSUNG_UA =
  "Mozilla/5.0 (Linux; Android 13; SM-G991B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/22.0 Chrome/111.0.0.0 Mobile Safari/537.36";

describe("uaFamilyOf (server + client mirrors)", () => {
  it("classifies Samsung Browser as samsung, not chrome", () => {
    expect(serverUa(SAMSUNG_UA)).toBe("samsung");
    expect(clientUa(SAMSUNG_UA)).toBe("samsung");
  });
  it("mirrors agree on common families", () => {
    const cases: [string, string][] = [
      ["Mozilla/5.0 Chrome/120 Safari/537.36", "chrome"],
      ["Mozilla/5.0 (Macintosh) Version/17 Safari/605.1.15", "safari"],
      ["Mozilla/5.0 Firefox/121.0", "firefox"],
      ["Mozilla/5.0 Edg/120.0", "edge"],
    ];
    for (const [ua, want] of cases) {
      expect(serverUa(ua)).toBe(want);
      expect(clientUa(ua)).toBe(want);
    }
  });
});

describe("ward reference data", () => {
  it("has all 17 constituencies reachable with an empty query", () => {
    expect(NAIROBI_CONSTITUENCIES.length).toBe(17);
    const groups = groupByConstituency(searchWards("", ALL_WARDS, ALL_WARDS.length));
    expect(groups.length).toBe(17);
  });
  it("resolves pre-correction slugs via aliases", () => {
    expect(getWardInfo("linyani-sarini")?.slug).toBe("lindi");
    expect(getWardInfo("vihiga")?.slug).toBe("viwandani");
    expect(getWardInfo("ngenombe")?.slug).toBe("ngei");
    expect(findWard("vihiga")?.name).toBe("Viwandani");
  });
  it("contains no county-outsider ward names", () => {
    const names = ALL_WARDS.map((w) => w.name.toLowerCase());
    expect(names).not.toContain("vihiga");
  });
});

describe("Other free-text capture", () => {
  const qChoice = {
    id: "q1",
    type: "multi_choice" as const,
    prompt: "Pick",
    isRequired: true,
    displayOrder: 0,
    maxChoices: null,
    allowOther: true,
    options: [{ id: "o1", label: "A", displayOrder: 0 }],
  };
  it("attaches otherText when provided, omits it when empty", () => {
    const withOther = buildAnswers([qChoice], { choices: { q1: ["o1"] }, ratings: {}, texts: {}, others: { q1: "  borehole  " } });
    expect(withOther).toEqual([{ questionId: "q1", optionIds: ["o1"], otherText: "borehole" }]);
    const without = buildAnswers([qChoice], { choices: { q1: ["o1"] }, ratings: {}, texts: {} });
    expect(without).toEqual([{ questionId: "q1", optionIds: ["o1"] }]);
  });
});

describe("performance outlook (deterministic, suppressed-aware)", () => {
  const data = {
    generatedAt: new Date().toISOString(),
    suppressionThreshold: 10,
    controllerName: "Office",
    methodology: "Self-selected sample.",
    totals: { polls: 1, acceptedResponses: 30 },
    polls: [
      {
        pollId: "p1",
        title: "Performance poll",
        status: "live" as const,
        isNgaaf: false,
        acceptedCount: 30,
        questions: [
          {
            questionId: "q1",
            prompt: "Rate us",
            type: "star_rating" as const,
            choices: [],
            ratings: [
              { value: 5, count: 20 },
              { value: 4, count: 10 },
              { value: 3, count: null as number | null },
              { value: 2, count: 0 },
              { value: 1, count: 0 },
            ],
          },
          {
            questionId: "q2",
            prompt: "Pick one",
            type: "single_choice" as const,
            choices: [
              { label: "Water", count: 18 },
              { label: "Roads", count: 12 },
            ],
            ratings: [],
          },
        ],
        demographics: [],
        themes: [],
      },
    ],
  };
  it("rescales averages and never fills suppressed cells", () => {
    expect(outlookScore(5)).toBe(100);
    expect(outlookScore(1)).toBe(0);
    expect(outlookScore(3)).toBe(50);
    const o = buildOutlook(data);
    // avg = (5*20 + 4*10) / 30 = 4.667 -> 92
    expect(o.index).toBe(92);
    expect(o.band).toBe("Strong");
    expect(o.perPoll[0].score).toBe(92);
  });
  it("returns null index when nothing is publishable", () => {
    const thin = { ...data, polls: [{ ...data.polls[0], questions: [{ ...data.polls[0].questions[0], ratings: [{ value: 5, count: null as number | null }] }] }] };
    expect(buildOutlook(thin).index).toBeNull();
  });
  it("rule recommendations flag leaders and low averages", () => {
    const o = buildOutlook(data);
    const recs = buildRuleRecommendations(data, o);
    expect(recs.some((r) => r.action === "maintain")).toBe(true);
    expect(recs.some((r) => r.reason.includes("Water"))).toBe(true);
  });
});
describe("results explainer (aggregate-only)", () => {
  const input = {
    pollTitle: "Test poll",
    acceptedCount: 25,
    lang: "en" as const,
    wardName: "Kangemi",
    constituency: "Westlands",
    choices: [{ prompt: "Pick one", options: [{ label: "A", count: 15 }, { label: "B", count: null as number | null }] }],
    ratings: [],
    themes: [],
  };
  it("fallback is deterministic and conclusive", () => {
    const a = buildExplainerFallback(input);
    const b = buildExplainerFallback(input);
    expect(a.summary).toBe(b.summary);
    expect(a.summary).toContain('"A"');
    expect(a.wardLine).toContain("Kangemi");
  });

  it("prompt carries no identity-shaped fields", () => {
    const { system, user } = buildExplainerPrompt(input);
    const blob = `${system}\n${user}`.toLowerCase();
    for (const f of ["voter", "ip_digest", "browser_digest", "first_name", "text_value"]) {
      expect(blob).not.toContain(f);
    }
    expect(user).toContain("hidden for privacy");
  });

  it("Kiswahili explainer prompt requires Swahili-only output", () => {
    const { system } = buildExplainerPrompt({ ...input, lang: "sw" });
    expect(system).toMatch(/Kiswahili/i);
    expect(system).toMatch(/Kiingereza/i);
  });

  it("fallback accurately identifies leader and does not declare 0-vote options as winners", () => {
    const passarisLeading = {
      pollTitle: "Nairobi Woman Rep 2027",
      acceptedCount: 2,
      lang: "en" as const,
      choices: [
        {
          prompt: "Who would you vote for?",
          options: [
            { label: "Faith Nguthu — UDA", count: 0 },
            { label: "Esther Passaris — ODM", count: 2 },
            { label: "Millicent Omanga — Independent", count: 0 },
          ],
        },
      ],
      ratings: [],
      themes: [],
    };
    const res = buildExplainerFallback(passarisLeading);
    expect(res.summary).toContain('"Esther Passaris — ODM" leads with 2 (100% of 2)');
    expect(res.summary).not.toContain('"Faith Nguthu — UDA"');

    const zeroVotes = {
      pollTitle: "Nairobi Woman Rep 2027",
      acceptedCount: 0,
      lang: "en" as const,
      choices: [
        {
          prompt: "Who would you vote for?",
          options: [
            { label: "Faith Nguthu — UDA", count: 0 },
            { label: "Esther Passaris — ODM", count: 0 },
          ],
        },
      ],
      ratings: [],
      themes: [],
    };
    const zeroRes = buildExplainerFallback(zeroVotes);
    expect(zeroRes.summary).toContain('No votes have been recorded for "Who would you vote for?" yet');
    expect(zeroRes.summary).not.toContain("most residents picked");
  });
});
