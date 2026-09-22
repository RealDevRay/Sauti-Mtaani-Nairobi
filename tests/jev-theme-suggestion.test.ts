import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const TAXONOMY = [
  { slug: "water", displayName: "Water" },
  { slug: "bursary-delay", displayName: "Bursary delays" },
];

// `systemOne` is mocked per-test via this holder so each test controls the
// resolved/rejected behaviour without re-mocking the module each time.
const systemOneMock = vi.fn();

vi.mock("@typesafe-ai/sdk", async () => {
  const actual = await vi.importActual<typeof import("@typesafe-ai/sdk")>(
    "@typesafe-ai/sdk"
  );
  return {
    ...actual,
    TypeSafeClient: vi.fn().mockImplementation(() => ({
      systemOne: systemOneMock,
    })),
  };
});

describe("theme suggestion via Jev", () => {
  let suggestThemesWithJev: typeof import("../lib/ai/jev-theme-suggestion").suggestThemesWithJev;
  let resetJevClientForTests: typeof import("../lib/ai/jev-client").resetJevClientForTests;
  const savedKey = process.env.TYPESAFE_API_KEY;

  beforeEach(async () => {
    vi.resetModules();
    systemOneMock.mockReset();
    ({ suggestThemesWithJev } = await import("../lib/ai/jev-theme-suggestion"));
    ({ resetJevClientForTests } = await import("../lib/ai/jev-client"));
    resetJevClientForTests();
  });

  afterEach(() => {
    resetJevClientForTests();
    if (savedKey === undefined) delete process.env.TYPESAFE_API_KEY;
    else process.env.TYPESAFE_API_KEY = savedKey;
  });

  it("degrades gracefully when no API key is configured", async () => {
    delete process.env.TYPESAFE_API_KEY;
    const result = await suggestThemesWithJev({ text: "water problems", themes: TAXONOMY });
    expect(result).toEqual({ ok: false, reason: "not_configured" });
    expect(systemOneMock).not.toHaveBeenCalled();
  });

  it("sends only the scrubbed answer text as state — never voter/ward/digest fields", async () => {
    process.env.TYPESAFE_API_KEY = "test-key";
    systemOneMock.mockResolvedValue({
      answers: { theme: { type: "choice", choice: "water", confidence: 0.9, probabilities: { water: 0.9, "bursary-delay": 0.1 } } },
      model: "jev-latest",
    });

    await suggestThemesWithJev({ text: "No water here. Call me 0712 345 678", themes: TAXONOMY });

    expect(systemOneMock).toHaveBeenCalledTimes(1);
    const request = systemOneMock.mock.calls[0][0];
    expect(request.state).not.toContain("0712");
    expect(request.state).toContain("[phone removed]");
    for (const forbidden of [
      "voter",
      "ward_slug",
      "age_band",
      "gender",
      "ip_digest",
      "browser_digest",
      "consent_timestamp",
    ]) {
      expect(JSON.stringify(request).toLowerCase()).not.toContain(forbidden);
    }
  });

  it("ranks the full probability distribution and reports scrubbed=true", async () => {
    process.env.TYPESAFE_API_KEY = "test-key";
    systemOneMock.mockResolvedValue({
      answers: {
        theme: {
          type: "choice",
          choice: "water",
          confidence: 0.7,
          probabilities: { water: 0.7, "bursary-delay": 0.3 },
        },
      },
      model: "jev-latest",
    });

    const result = await suggestThemesWithJev({
      text: "No water here. Call me 0712 345 678",
      themes: TAXONOMY,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.suggestions.map((s) => s.slug)).toEqual(["water", "bursary-delay"]);
      expect(result.suggestions[0].confidence).toBe(0.7);
      expect(result.model).toBe("jev-latest");
      expect(result.scrubbed).toBe(true);
    }
  });

  it("hallucinated/off-taxonomy slugs never survive into suggestions", async () => {
    process.env.TYPESAFE_API_KEY = "test-key";
    systemOneMock.mockResolvedValue({
      answers: {
        theme: {
          type: "choice",
          choice: "water",
          confidence: 0.6,
          probabilities: { water: 0.6, tribal_affiliation: 0.4 },
        },
      },
      model: "jev-latest",
    });

    const result = await suggestThemesWithJev({ text: "water problems", themes: TAXONOMY });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.suggestions.map((s) => s.slug)).toEqual(["water"]);
  });

  it("degrades gracefully when the SDK call throws", async () => {
    process.env.TYPESAFE_API_KEY = "test-key";
    systemOneMock.mockRejectedValue(new Error("network down"));

    const result = await suggestThemesWithJev({ text: "water problems", themes: TAXONOMY });
    expect(result).toEqual({ ok: false, reason: "ai_unavailable" });
  });

  it("rejects empty text and empty taxonomy before ever calling the SDK", async () => {
    process.env.TYPESAFE_API_KEY = "test-key";
    expect(await suggestThemesWithJev({ text: "  ", themes: TAXONOMY })).toEqual({
      ok: false,
      reason: "empty_text",
    });
    expect(await suggestThemesWithJev({ text: "water", themes: [] })).toEqual({
      ok: false,
      reason: "no_taxonomy",
    });
    expect(systemOneMock).not.toHaveBeenCalled();
  });
});
