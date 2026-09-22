import { describe, it, expect } from "vitest";
import {
  isSensitiveKey,
  redactMeta,
  safeMessage,
  logError,
  logInfo,
} from "../lib/observability";
import {
  csvLines,
  jsonChunks,
  streamCsv,
  streamJson,
  assertExportSafe,
  assertExportSafeDto,
  buildPublicExport,
  toCsv,
} from "../lib/exports";
import { buildDailyTrend, suppressSmallCell } from "../lib/aggregates";
import {
  isQuestionAnswered,
  pollProgress,
  requiredValidationError,
  buildAnswers,
  orderedQuestions,
} from "../lib/poll-form-logic";
import type { PollQuestion } from "../lib/polls";

function captureConsole<T>(fn: () => T): { result: T; errors: string[]; logs: string[] } {
  const errors: string[] = [];
  const logs: string[] = [];
  const origError = console.error;
  const origLog = console.log;
  console.error = (...args: unknown[]) => errors.push(args.map(String).join(" "));
  console.log = (...args: unknown[]) => logs.push(args.map(String).join(" "));
  try {
    return { result: fn(), errors, logs };
  } finally {
    console.error = origError;
    console.log = origLog;
  }
}

function sampleExport() {
  const agg = {
    pollId: "11111111-1111-4111-8111-111111111111",
    acceptedCount: 42,
    choiceCounts: [],
    ratingCounts: [],
    demographicBreakdown: [],
    themes: [{ slug: "water", displayName: "Water", n: 15 }],
  };
  return buildPublicExport(agg, {
    title: "Water & services",
    methodology: "Self-selected sample.",
    questions: [],
  });
}

describe("observability: redaction before serialization", () => {
  it("sensitive keys are redacted even when a caller mistakenly passes them", () => {
    const meta = redactMeta({
      voterId: "abc",
      ip: "192.0.2.1",
      ipAddress: "192.0.2.1",
      browser_digest: "deadbeef",
      email: "x@y.z",
      phoneNumber: "0712345678",
      safeCount: 3,
    });
    expect(meta.voterId).toBe("[redacted]");
    expect(meta.ip).toBe("[redacted]");
    expect(meta.ipAddress).toBe("[redacted]");
    expect(meta.browser_digest).toBe("[redacted]");
    expect(meta.email).toBe("[redacted]");
    expect(meta.phoneNumber).toBe("[redacted]");
    expect(meta.safeCount).toBe(3);
  });

  it("nested sensitive keys are redacted recursively", () => {
    const meta = redactMeta({ details: { voter_id: "x", note: "ok" } });
    expect((meta.details as Record<string, unknown>).voter_id).toBe("[redacted]");
    expect((meta.details as Record<string, unknown>).note).toBe("ok");
  });

  it("isSensitiveKey flags identity-shaped keys only", () => {
    expect(isSensitiveKey("ip_digest")).toBe(true);
    expect(isSensitiveKey("firstName")).toBe(true);
    expect(isSensitiveKey("api_key")).toBe(true);
    expect(isSensitiveKey("wardSlug")).toBe(false);
    expect(isSensitiveKey("count")).toBe(false);
  });

  it("error output is one line, truncated, with no stack traces", () => {
    const err = new Error(`boom\nline2\n${"x".repeat(500)}`);
    const msg = safeMessage(err);
    expect(msg).not.toContain("\n");
    expect(msg.length).toBeLessThanOrEqual(301);
    expect(safeMessage({ message: 42 })).toBeTruthy();
  });

  it("logError/logInfo emit structured single-line JSON and never throw", () => {
    const { errors, logs } = captureConsole(() => {
      logError("test.scope", new Error("broken"), { pollId: "p1", ip: "1.2.3.4" });
      logInfo("test.scope", "all good", { count: 2 });
    });
    expect(errors.length).toBe(1);
    expect(errors[0]).toContain('"scope":"test.scope"');
    expect(errors[0]).toContain('"level":"error"');
    expect(errors[0]).toContain("[redacted]");
    expect(logs.length).toBe(1);
    expect(logs[0]).toContain('"level":"info"');
  });
});

describe("export streaming helpers", () => {
  it("csvLines matches the joined toCsv output", () => {
    const exp = sampleExport();
    expect(csvLines(exp).join("\n")).toBe(toCsv(exp));
  });

  it("jsonChunks concatenate into valid JSON equivalent to the object", () => {
    const exp = sampleExport();
    const joined = jsonChunks(exp).join("");
    expect(JSON.parse(joined)).toEqual(JSON.parse(JSON.stringify(exp)));
  });

  it("both streams drain to the same content as their string forms", async () => {
    const exp = sampleExport();
    const read = async (s: ReadableStream<Uint8Array>) => {
      const reader = s.getReader();
      const decoder = new TextDecoder();
      let out = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        out += decoder.decode(value);
      }
      return out;
    };
    expect(await read(streamCsv(exp))).toBe(toCsv(exp));
    expect(JSON.parse(await read(streamJson(exp)))).toEqual(JSON.parse(JSON.stringify(exp)));
  });

  it("streamed exports still pass the forbidden-field assertion", () => {
    const exp = sampleExport();
    expect(() => assertExportSafeDto(exp)).not.toThrow();
    expect(() => assertExportSafe(JSON.stringify(exp))).not.toThrow();
    expect(() => assertExportSafe(toCsv(exp))).not.toThrow();
  });
});

describe("daily trend bucketing", () => {
  it("produces a gap-free series ending today and counts per day", () => {
    const now = new Date("2026-03-10T12:00:00Z");
    const trend = buildDailyTrend(
      [
        { submitted_at: "2026-03-10T09:00:00Z" },
        { submitted_at: "2026-03-10T10:00:00Z" },
        { submitted_at: "2026-03-04T08:00:00Z" },
      ],
      7,
      now
    );
    expect(trend.length).toBe(7);
    expect(trend[6]).toEqual({ day: "2026-03-10", n: 2 });
    expect(trend[0]).toEqual({ day: "2026-03-04", n: 1 });
    expect(trend[3].n).toBe(0);
  });

  it("ignores malformed timestamps and out-of-window rows", () => {
    const now = new Date("2026-03-10T12:00:00Z");
    const trend = buildDailyTrend(
      [{ submitted_at: "not-a-date" }, { submitted_at: "2020-01-01T00:00:00Z" }],
      3,
      now
    );
    expect(trend.reduce((s, d) => s + d.n, 0)).toBe(0);
    expect(trend.length).toBe(3);
  });
});

describe("poll form logic (client mirror of server rules)", () => {
  const qChoice = {
    id: "q1",
    type: "multi_choice" as const,
    prompt: "Pick issues",
    isRequired: true,
    displayOrder: 0,
    maxChoices: 2,
    allowOther: false,
    options: [
      { id: "o1", label: "Water", displayOrder: 0 },
      { id: "o2", label: "Roads", displayOrder: 1 },
      { id: "o3", label: "Other", displayOrder: 2 },
    ],
  };
  const qRating = { ...qChoice, id: "q2", type: "emoji_scale" as const, maxChoices: null, options: [] };
  const qText = {
    ...qChoice,
    id: "q3",
    type: "open_text" as const,
    isRequired: false,
    maxChoices: null,
    options: [],
  };

  it("progress counts answered questions and reports completion", () => {
    const p0 = pollProgress([qChoice, qRating, qText], { choices: {}, ratings: {}, texts: {} });
    expect(p0.answered).toBe(0);
    expect(p0.allRequiredAnswered).toBe(false);
    const p1 = pollProgress([qChoice, qRating, qText], {
      choices: { q1: ["o1"] },
      ratings: { q2: 4 },
      texts: {},
    });
    expect(p1.answered).toBe(2);
    expect(p1.allRequiredAnswered).toBe(true);
    expect(p1.percent).toBe(67);
  });

  it("required validation blocks unanswered required choice/rating questions", () => {
    const draft = { choices: {}, ratings: {}, texts: {} };
    expect(requiredValidationError([qChoice, qRating], draft)?.questionId).toBe("q1");
    const withChoice = { ...draft, choices: { q1: ["o1"] } };
    expect(requiredValidationError([qChoice, qRating], withChoice)?.questionId).toBe("q2");
    const complete = { ...withChoice, ratings: { q2: 3 } };
    expect(requiredValidationError([qChoice, qRating], complete)).toBeNull();
  });

  it("required open-text answers are not blocked client-side", () => {
    const requiredText = { ...qText, isRequired: true };
    expect(requiredValidationError([requiredText], { choices: {}, ratings: {}, texts: {} })).toBeNull();
  });

  it("buildAnswers mirrors the legacy submission payload shape", () => {
    const answers = buildAnswers([qChoice, qRating, qText], {
      choices: { q1: ["o1", "o2"] },
      ratings: { q2: 5 },
      texts: { q3: "  more water  " },
    });
    expect(answers).toEqual([
      { questionId: "q1", optionIds: ["o1", "o2"] },
      { questionId: "q2", ratingValue: 5 },
      { questionId: "q3", textValue: "more water" },
    ]);
  });

  it("isQuestionAnswered understands every question type", () => {
    const empty = { choices: {}, ratings: {}, texts: {} };
    expect(isQuestionAnswered(qChoice, empty)).toBe(false);
    expect(isQuestionAnswered(qChoice, { ...empty, choices: { q1: ["o3"] } })).toBe(true);
    expect(isQuestionAnswered(qRating, { ...empty, ratings: { q2: 2 } })).toBe(true);
    expect(isQuestionAnswered(qText, { ...empty, texts: { q3: " " } })).toBe(false);
    expect(isQuestionAnswered(qText, { ...empty, texts: { q3: "hi" } })).toBe(true);
  });

  it("orderedQuestions sorts by displayOrder without mutating the input", () => {
    const b = { ...qRating, displayOrder: 2 };
    const a = { ...qChoice, displayOrder: 1 };
    const input = [b, a];
    expect(orderedQuestions(input).map((q) => q.id)).toEqual(["q1", "q2"]);
    expect(input[0].id).toBe("q2");
  });

  it("suppression threshold stays consistent across helpers", () => {
    expect(suppressSmallCell(9, 10)).toBeNull();
    expect(suppressSmallCell(10, 10)).toBe(10);
  });
});

