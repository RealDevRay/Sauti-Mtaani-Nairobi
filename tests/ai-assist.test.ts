import { describe, it, expect } from "vitest";
import {
  buildThemeSuggestionPrompt,
  suggestThemes,
  themeSuggestionMessage,
} from "../lib/ai/theme-suggestion";
import {
  buildModerationPrompt,
  heuristicModeration,
  moderateOpenText,
  moderationLabel,
} from "../lib/ai/moderation";
import { THEME_SUGGESTION_MODEL, MODERATION_MODEL } from "../lib/ai/models";
import { withinDailyBudget } from "../lib/ai/guardrails";

const TAXONOMY = [
  { slug: "water", displayName: "Water" },
  { slug: "bursary-delay", displayName: "Bursary delays" },
];

/** Install a fetch mock for the duration of `fn`, restoring afterwards. */
async function withMockFetch<T>(
  impl: (url: string, init?: RequestInit) => Response,
  fn: () => Promise<T>
): Promise<T> {
  const saved = process.env.GROQ_API_KEY;
  const originalFetch = globalThis.fetch;
  process.env.GROQ_API_KEY = "test-key";
  globalThis.fetch = (async (url: unknown, init?: unknown) =>
    impl(String(url), init as RequestInit | undefined)) as typeof fetch;
  try {
    return await fn();
  } finally {
    globalThis.fetch = originalFetch;
    if (saved === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = saved;
  }
}

function groqReply(content: string): Response {
  return new Response(JSON.stringify({ choices: [{ message: { content } }] }), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

describe("theme suggestion", () => {
  it("prompt contains only answer text + taxonomy — never identity fields", () => {
    const { system, user } = buildThemeSuggestionPrompt("Water is a problem here", TAXONOMY);
    const payload = `${system}\n${user}`.toLowerCase();
    for (const forbidden of [
      "voter",
      "ward_slug",
      "age_band",
      "gender",
      "first_name",
      "ip_digest",
      "browser_digest",
      "consent_timestamp",
      "poll_submissions",
    ]) {
      expect(payload).not.toContain(forbidden);
    }
    expect(user).toContain("water");
    expect(system).toContain("Never output, repeat, quote or summarise");
  });

  it("uses the cheap classification model, not the moderation model", async () => {
    let capturedModel = "";
    await withMockFetch(
      (_url, init) => {
        capturedModel = JSON.parse(String(init?.body ?? "{}")).model;
        return groqReply('{"suggestions":[]}');
      },
      async () => {
        await suggestThemes({ text: "no water at all", themes: TAXONOMY });
        expect(capturedModel).toBe(THEME_SUGGESTION_MODEL);
        expect(capturedModel).not.toBe(MODERATION_MODEL);
      }
    );
  });

  it("scrubs obvious contact details from the outbound prompt", async () => {
    let capturedBody = "";
    await withMockFetch(
      (_url, init) => {
        capturedBody = String(init?.body ?? "");
        return groqReply('{"suggestions":[{"slug":"water","confidence":0.9}]}');
      },
      async () => {
        const result = await suggestThemes({ text: "No water here. Call me 0712 345 678", themes: TAXONOMY });
        expect(result.ok).toBe(true);
        expect(capturedBody).not.toContain("0712");
        expect(capturedBody).toContain("[phone removed]");
        if (result.ok) expect(result.scrubbed).toBe(true);
      }
    );
  });

  it("hallucinated slugs never survive into suggestions", async () => {
    await withMockFetch(
      () =>
        groqReply(
          '{"suggestions":[{"slug":"tribal_affiliation","confidence":0.99},{"slug":"water","confidence":0.8}]}'
        ),
      async () => {
        const result = await suggestThemes({ text: "water problems", themes: TAXONOMY });
        expect(result.ok).toBe(true);
        if (result.ok) expect(result.suggestions.map((s) => s.slug)).toEqual(["water"]);
      }
    );
  });

  it("degrades gracefully when no API key is configured", async () => {
    const saved = process.env.GROQ_API_KEY;
    delete process.env.GROQ_API_KEY;
    try {
      const result = await suggestThemes({ text: "water problems", themes: TAXONOMY });
      expect(result).toEqual({ ok: false, reason: "not_configured" });
      expect(themeSuggestionMessage("not_configured")).toMatch(/manual/i);
    } finally {
      if (saved !== undefined) process.env.GROQ_API_KEY = saved;
    }
  });
});

describe("moderation pre-filter", () => {
  it("runs fully offline via the heuristic when no API key exists", async () => {
    const saved = process.env.GROQ_API_KEY;
    delete process.env.GROQ_API_KEY;
    try {
      const verdict = await moderateOpenText({ text: "These people are useless idiots" });
      expect(verdict.flagged).toBe(true);
      expect(verdict.categories).toContain("abuse");
      expect(verdict.source).toBe("heuristic");
    } finally {
      if (saved !== undefined) process.env.GROQ_API_KEY = saved;
    }
  });

  it("criticism of officials is NOT flagged as abuse", () => {
    const verdict = heuristicModeration(
      "The office never answers calls and the staff are not doing their job properly."
    );
    expect(verdict.flagged).toBe(false);
    expect(verdict.categories).toEqual(["none"]);
  });

  it("flags PII-shaped content deterministically", () => {
    const verdict = heuristicModeration("You can reach me on 0712 345 678 about the bursary");
    expect(verdict.flagged).toBe(true);
    expect(verdict.categories).toContain("pii");
  });

  it("never lets the model suppress what the heuristic found", async () => {
    await withMockFetch(
      () => groqReply('{"flagged":false,"categories":[]}'),
      async () => {
        const verdict = await moderateOpenText({ text: "call 0712 345 678" });
        expect(verdict.flagged).toBe(true);
        expect(verdict.categories).toContain("pii");
        expect(verdict.source).toBe("heuristic+model");
      }
    );
  });

  it("merges model categories with the heuristic and uses the safety model", async () => {
    let capturedModel = "";
    await withMockFetch(
      (_url, init) => {
        capturedModel = JSON.parse(String(init?.body ?? "{}")).model;
        return groqReply('{"flagged":true,"categories":["threat"]}');
      },
      async () => {
        const verdict = await moderateOpenText({ text: "ordinary feedback" });
        expect(capturedModel).toBe(MODERATION_MODEL);
        expect(verdict.flagged).toBe(true);
        expect(verdict.categories).toContain("threat");
      }
    );
  });

  it("never echoes resident text in the outbound moderation prompt", () => {
    const { system, user } = buildModerationPrompt("Water shortage at Kangemi");
    expect(system).toContain("never repeat, quote or summarise");
    expect(user).toContain("Water shortage at Kangemi");
    expect(system.toLowerCase()).not.toContain("kangemi");
  });

  it("moderationLabel produces plain-language staff copy", () => {
    expect(moderationLabel(["pii", "threat"])).toBe("possible personal details, possible threat");
  });
});

describe("AI call budget guardrail", () => {
  it("blocks when the 24h budget is exhausted", () => {
    expect(withinDailyBudget(200, 200)).toBe(false);
    expect(withinDailyBudget(199, 200)).toBe(true);
    expect(withinDailyBudget(0, 1)).toBe(true);
  });

  it("treats malformed usage/budget as no-budget rather than unlimited", () => {
    expect(withinDailyBudget(-1, 200)).toBe(false);
    expect(withinDailyBudget(0, 0)).toBe(false);
    expect(withinDailyBudget(0, Number.NaN)).toBe(false);
  });
});
