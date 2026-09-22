import { describe, it, expect, vi, beforeEach } from "vitest";
import { buildCombinedSummaryPrompt, buildFallbackSummary, summarizeCombinedResults } from "../lib/ai/combined-summary";
import { buildDocxReport } from "../lib/reports/docx-report";
import { buildPdfReport } from "../lib/reports/pdf-report";
import type { CombinedReportData } from "../lib/reports/report-data";

function sampleData(): CombinedReportData {
  return {
    generatedAt: new Date().toISOString(),
    suppressionThreshold: 10,
    controllerName: "Office of the Nairobi Woman Representative",
    methodology: "Self-selected sample.",
    totals: { polls: 1, acceptedResponses: 25 },
    polls: [
      {
        pollId: "p1",
        title: "Test poll",
        status: "live",
        isNgaaf: false,
        acceptedCount: 25,
        questions: [
          {
            questionId: "q1",
            prompt: "Pick one",
            type: "single_choice",
            choices: [
              { label: "A", count: 15 },
              { label: "B", count: null },
              { label: "C", count: 0 },
            ],
            ratings: [],
          },
        ],
        demographics: [
          { dimension: "constituency", key: "westlands", count: 15 },
          { dimension: "ward", key: "kangemi", count: null },
        ],
        themes: [{ slug: "water", displayName: "Water", count: 12 }],
      },
    ],
  };
}

describe("combined summary prompt privacy", () => {
  it("payload contains no identity-shaped fields", () => {
    const { system, user } = buildCombinedSummaryPrompt(sampleData());
    const blob = `${system}\n${user}`.toLowerCase();
    for (const f of ["voter", "ip_digest", "browser_digest", "first_name", "consent_timestamp", "text_value"]) {
      expect(blob).not.toContain(f);
    }
  });
  it("renders suppressed cells as hidden, never 0", () => {
    const data = sampleData();
    data.polls[0].themes = [
      { slug: "a", displayName: "A", count: null },
      { slug: "b", displayName: "B", count: 0 },
    ];
    const { user } = buildCombinedSummaryPrompt(data);
    expect(user).toContain("hidden (fewer than 10)");
  });
});

describe("fallback summary (never hard-fails)", () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });
  it("returns fallback with key unset and makes no network call", async () => {
    vi.stubEnv("GROQ_API_KEY", "");
    delete process.env.GROQ_API_KEY;
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const r = await summarizeCombinedResults(sampleData());
    expect(r.source).toBe("fallback");
    expect(r.summary.length).toBeGreaterThan(20);
    expect(fetchSpy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
  });
  it("is deterministic", () => {
    expect(buildFallbackSummary(sampleData())).toBe(buildFallbackSummary(sampleData()));
  });
});

describe("generators", () => {
  it("docx returns a buffer starting PK\\x03\\x04", async () => {
    const buf = await buildDocxReport(sampleData(), { summary: "Hello.", source: "fallback" });
    expect(Buffer.isBuffer(buf)).toBe(true);
    expect(buf[0]).toBe(0x50);
    expect(buf[1]).toBe(0x4b);
    expect(buf[2]).toBe(0x03);
    expect(buf[3]).toBe(0x04);
  });
  it("pdf returns a buffer starting %PDF", async () => {
    const buf = await buildPdfReport(sampleData(), { summary: "Hello.", source: "fallback" });
    expect(Buffer.isBuffer(buf)).toBe(true);
    expect(buf.slice(0, 4).toString()).toBe("%PDF");
  }, 30000);
  it("both run with every cell suppressed", async () => {
    const data = sampleData();
    data.polls[0].questions[0].choices = [{ label: "A", count: null }];
    data.polls[0].themes = [{ slug: "x", displayName: "X", count: null }];
    await expect(buildDocxReport(data, { summary: "s", source: "fallback" })).resolves.toBeTruthy();
    await expect(buildPdfReport(data, { summary: "s", source: "fallback" })).resolves.toBeTruthy();
  }, 30000);
});
