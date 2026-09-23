import { describe, it, expect } from "vitest";
import { uaFamilyOf as serverUa } from "../lib/anti-abuse";
import { uaFamilyOf as clientUa } from "../lib/browser-client";
import { ALL_WARDS, getWardInfo, NAIROBI_CONSTITUENCIES } from "../lib/nairobi-wards";
import { searchWards, groupByConstituency, findWard } from "../lib/ward-search";
import { buildAnswers } from "../lib/poll-form-logic";
import { buildExplainerFallback, buildExplainerPrompt } from "../lib/ai/results-explainer";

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
    expect(user).toContain("hidden (fewer than 10)");
  });
});
