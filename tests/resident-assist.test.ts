import { describe, it, expect } from "vitest";
import {
  buildAssistPrompt,
  answerResidentQuestion,
  assistMessage,
  offlineAssistAnswer,
} from "../lib/ai/resident-assist";
import { askAssistant } from "../lib/assist-service";
import { officeWhatsAppGreeting } from "../lib/office";
import { RESIDENT_ASSIST_MODEL, SUMMARY_MODEL } from "../lib/ai/models";
import { GROQ_MAX_SYSTEM_CHARS, GROQ_MAX_USER_CHARS } from "../lib/ai/groq-client";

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

describe("resident assistant (\"Ask Sauti Mtaani\")", () => {
  it("prompt never carries voter identity fields, only the question and public facts", () => {
    const { system, user } = buildAssistPrompt("Will this affect my bursary?", "en");
    const payload = `${system}\n${user}`.toLowerCase();
    for (const forbidden of [
      "voter",
      "ward_slug",
      "age_band",
      "ip_digest",
      "browser_digest",
      "consent_timestamp",
      "poll_submissions",
    ]) {
      expect(payload).not.toContain(forbidden);
    }
    expect(user).toContain("bursary");
    expect(system).toContain("nonpartisan");
  });

  it("grounds bursary/grant/office answers in verified facts, still identity-free", () => {
    for (const lang of ["en", "sw"] as const) {
      const { user } = buildAssistPrompt("How do I apply for a bursary?", lang);
      expect(user).toContain("ngaaf.go.ke");
      expect(user).toContain("uwezo.go.ke");
      expect(user).toContain("+254 796 303 101");
      expect(user).toContain("Komarock");
      const payload = user.toLowerCase();
      for (const forbidden of ["voter", "ward_slug", "age_band", "ip_digest", "browser_digest", "poll_submissions"]) {
        expect(payload).not.toContain(forbidden);
      }
    }
  });
  it("instructs the model to answer in the resident's language", () => {
    const en = buildAssistPrompt("How do I take part?", "en");
    const sw = buildAssistPrompt("Nawezaje kushiriki?", "sw");
    expect(en.system).toContain("English");
    expect(sw.system).toContain("Kiswahili");
  });

  it("keeps Groq prompts within lib/ai/groq-client size limits", () => {
    for (const lang of ["en", "sw"] as const) {
      const { system, user } = buildAssistPrompt(
        "Call me on 0712 345 678 about my ward and the Women Reps poll ratings",
        lang
      );
      expect(system.length).toBeLessThanOrEqual(GROQ_MAX_SYSTEM_CHARS);
      expect(user.length).toBeLessThanOrEqual(GROQ_MAX_USER_CHARS);
    }
  });

  it("uses the small, fast free-tier-friendly model, not a staff-only model", async () => {
    let capturedModel = "";
    await withMockFetch(
      (_url, init) => {
        capturedModel = JSON.parse(String(init?.body ?? "{}")).model;
        return groqReply('{"answer":"Yes it is safe.","inScope":true}');
      },
      async () => {
        await answerResidentQuestion({ question: "Is this safe?", lang: "en" });
        expect(capturedModel).toBe(RESIDENT_ASSIST_MODEL);
        expect(capturedModel).not.toBe(SUMMARY_MODEL);
      }
    );
  });

  it("scrubs obvious contact details from the outbound question", async () => {
    let capturedBody = "";
    await withMockFetch(
      (_url, init) => {
        capturedBody = String(init?.body ?? "");
        return groqReply('{"answer":"Thanks for your question.","inScope":true}');
      },
      async () => {
        const result = await answerResidentQuestion({
          question: "Call me on 0712 345 678 about my ward",
          lang: "en",
        });
        expect(result.ok).toBe(true);
        expect(capturedBody).not.toContain("0712");
        expect(capturedBody).toContain("[phone removed]");
      }
    );
  });

  it("never calls the model for abusive input — degrades to a flagged refusal", async () => {
    const saved = process.env.GROQ_API_KEY;
    process.env.GROQ_API_KEY = "test-key";
    let called = false;
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async () => {
      called = true;
      return groqReply('{"answer":"x","inScope":true}');
    }) as typeof fetch;
    try {
      const result = await answerResidentQuestion({
        question: "You people are useless idiots",
        lang: "en",
      });
      expect(result).toEqual({ ok: false, reason: "flagged" });
      expect(called).toBe(false);
    } finally {
      globalThis.fetch = originalFetch;
      if (saved === undefined) delete process.env.GROQ_API_KEY;
      else process.env.GROQ_API_KEY = saved;
    }
  });

  it("degrades gracefully when no API key is configured", async () => {
    const saved = process.env.GROQ_API_KEY;
    delete process.env.GROQ_API_KEY;
    try {
      const result = await answerResidentQuestion({ question: "How do I take part?", lang: "en" });
      expect(result).toEqual({ ok: false, reason: "not_configured" });
      expect(assistMessage("not_configured", "en")).toMatch(/Privacy Notice/);
      expect(assistMessage("not_configured", "sw")).toMatch(/Taarifa ya Faragha/);
    } finally {
      if (saved !== undefined) process.env.GROQ_API_KEY = saved;
    }
  });

  it("rejects an empty or over-length question before ever calling Groq", async () => {
    const empty = await answerResidentQuestion({ question: "   ", lang: "en" });
    expect(empty).toEqual({ ok: false, reason: "empty_question" });

    const tooLong = await answerResidentQuestion({ question: "a".repeat(301), lang: "en" });
    expect(tooLong).toEqual({ ok: false, reason: "question_too_long" });
  });

  it("falls back safely on malformed model output", async () => {
    await withMockFetch(
      () => groqReply("not json"),
      async () => {
        const result = await answerResidentQuestion({ question: "How do I take part?", lang: "en" });
        expect(result.ok).toBe(false);
      }
    );
  });

  it("bilingual fallback messages are always distinct per language", () => {
    const reasons = [
      "not_configured",
      "empty_question",
      "question_too_long",
      "flagged",
      "ai_unavailable",
      "invalid_output",
    ] as const;
    for (const r of reasons) {
      expect(assistMessage(r, "en")).not.toBe(assistMessage(r, "sw"));
    }
  });

  it("WhatsApp greeting is courteous in both languages, open-ended for the resident", () => {
    expect(officeWhatsAppGreeting("en")).toBe(
      "Hello Office of the Woman Rep Nairobi County, I have a question about "
    );
    expect(officeWhatsAppGreeting("sw")).toBe(
      "Habari Ofisi ya Mwakilishi wa Wanawake Kaunti ya Nairobi, nina swali kuhusu "
    );
  });

  it("offline FAQ answers the exact quick-question presets with no env configured", async () => {
    expect(offlineAssistAnswer("How do I apply for a bursary?", "en")).toMatch(/ngaaf\.go\.ke/);
    expect(offlineAssistAnswer("How do I apply for a group grant?", "en")).toMatch(/uwezo\.go\.ke/i);
    expect(offlineAssistAnswer("How do I confirm my approval?", "en")).toMatch(/SMS/);
    expect(offlineAssistAnswer("Ninaombaje bursari?", "sw")).toMatch(/ngaaf\.go\.ke/);
    expect(offlineAssistAnswer("Ninaombaje ruzuku ya kikundi?", "sw")).toMatch(/uwezo\.go\.ke/i);
    expect(offlineAssistAnswer("Nitajuaje ombi langu limekubaliwa?", "sw")).toMatch(/SMS/);
    expect(offlineAssistAnswer("What is the capital of France?", "en")).toBeNull();
  });

  it("askAssistant answers bursary presets offline without Groq/Supabase env", async () => {
    const savedGroq = process.env.GROQ_API_KEY;
    const savedSalt = process.env.IP_HASH_SALT;
    const savedUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.GROQ_API_KEY;
    delete process.env.IP_HASH_SALT;
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    try {
      const en = await askAssistant({ question: "How do I apply for a bursary?", lang: "en", normalizedIp: null });
      expect(en.ok).toBe(true);
      if (en.ok) expect(en.answer).toMatch(/ngaaf\.go\.ke/);
      const sw = await askAssistant({ question: "Ninaombaje bursari?", lang: "sw", normalizedIp: null });
      expect(sw.ok).toBe(true);
      if (sw.ok) expect(sw.answer).toMatch(/ngaaf\.go\.ke/);
    } finally {
      if (savedGroq !== undefined) process.env.GROQ_API_KEY = savedGroq;
      if (savedSalt !== undefined) process.env.IP_HASH_SALT = savedSalt;
      if (savedUrl !== undefined) process.env.NEXT_PUBLIC_SUPABASE_URL = savedUrl;
    }
  });
});
