import { createSupabaseServiceClient } from "./supabase-server";
import { digestForRateLimit } from "./network";
import { releaseAiBudgetHold, reserveAiBudget } from "./ai/guardrails";
import { RATE_LIMIT_LANES, reserveRateLimit, RATE_LIMIT_DEFAULTS } from "./rate-limit";
import { aiDailyCallBudget } from "./env";
import { AI_ACTIONS } from "./ai/models";
import { heuristicModeration } from "./ai/moderation";
import { answerResidentQuestion, assistMessage, offlineAssistAnswer, type AssistLang } from "./ai/resident-assist";
import { writeAudit } from "./staff";
import { logError } from "./observability";

/**
 * DB-touching orchestration for the public "Ask Sauti Mtaani" assistant.
 * `lib/ai/resident-assist.ts` stays pure (prompt building + the Groq call);
 * this module owns rate limiting, the shared AI daily budget and audit
 * logging — the same separation `lib/submission.ts` uses for poll answers.
 *
 * Privacy: `security_events`/`audit_log` rows never carry the question or
 * answer text, only an ip digest and coarse metadata — identical treatment to
 * every other anti-abuse event in this app.
 */

export type AskAssistantResult =
  | { ok: true; answer: string; inScope: boolean; source: "offline" | "ai" }
  | { ok: false; code: "rate_limited" | "unavailable" | "invalid"; message: string; debug?: string; retryAfter?: number };

const RATE_LIMIT_EVENT = "assist_rate_limited";
const QUERY_EVENT = "assist_query";

export async function askAssistant(input: {
  question: string;
  lang: AssistLang;
  normalizedIp: string | null;
}): Promise<AskAssistantResult> {
  const question = (input.question ?? "").trim();
  if (question.length === 0 || [...question].length > 300) {
    return { ok: false, code: "invalid", message: assistMessage("empty_question", input.lang) };
  }

  // Offline fast path: core FAQ intents (bursary, group grant, approval
  // status, office location) are answered from static public facts with no
  // Groq key, DB, rate-limit or budget dependency — so the quick-question
  // presets keep working on a bare deploy with zero env configured.
  // Moderation still runs first so abusive input can never pull even a
  // static answer.
  const pre = heuristicModeration(question);
  if (pre.flagged && !pre.categories.every((c) => c === "pii")) {
    return { ok: false, code: "invalid", message: assistMessage("flagged", input.lang) };
  }
  const offline = offlineAssistAnswer(question, input.lang);
  if (offline) {
    return { ok: true, answer: offline, inScope: true, source: "offline" };
  }

  // Fail OPEN to the AI when only the abuse-metering env is missing: a
  // missing IP_HASH_SALT / Supabase URL must never block a configured Groq
  // key. Rate limiting degrades to a shared in-memory bucket below instead.
  const ipSalt = process.env.IP_HASH_SALT ?? null;
  const ipDigest = ipSalt ? digestForRateLimit(input.normalizedIp, ipSalt) : null;

  let sb: Awaited<ReturnType<typeof createSupabaseServiceClient>> | null = null;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (supabaseUrl) {
    try {
      sb = await createSupabaseServiceClient();
    } catch (err) {
      logError("assist.supabase_unavailable", err);
      sb = null;
    }
  }

  const assistLimits = RATE_LIMIT_DEFAULTS.assist;
  const maxPer10Min = Number(process.env[assistLimits.envMax] ?? assistLimits.defaultMax);

  if (!sb || !ipDigest) {
    return {
      ok: false,
      code: "unavailable",
      message: assistMessage("ai_unavailable", input.lang),
      debug: "meter_unavailable",
    };
  }

  const reserved = await reserveRateLimit(sb, {
    lane: RATE_LIMIT_LANES.assist,
    ipDigest,
    max: maxPer10Min,
    windowSeconds: assistLimits.windowSeconds,
  });
  if (!reserved) {
    return {
      ok: false,
      code: "unavailable",
      message: assistMessage("ai_unavailable", input.lang),
      debug: "meter_unavailable",
    };
  }
  if (!reserved.allowed) {
    await sb.from("security_events").insert({
      event_type: RATE_LIMIT_EVENT,
      ip_digest: ipDigest,
      details: { lane: RATE_LIMIT_LANES.assist },
    });
    return {
      ok: false,
      code: "rate_limited",
      message: assistMessage("flagged", input.lang),
      retryAfter: reserved.retryAfter,
    };
  }

  const budget = aiDailyCallBudget();
  const budgetHold = await reserveAiBudget(budget, true);
  if (!budgetHold.ok) {
    logError(
      "assist.budget_exhausted",
      new Error(`daily budget ${budget} gate=${budgetHold.reason}`)
    );
    return {
      ok: false,
      code: "unavailable",
      message: assistMessage("ai_unavailable", input.lang),
      debug: budgetHold.reason === "exhausted" ? "budget_exhausted" : "meter_unavailable",
      retryAfter: budgetHold.retryAfter,
    };
  }

  const result = await answerResidentQuestion({ question, lang: input.lang });

  await sb.from("security_events").insert({
    event_type: QUERY_EVENT,
    ip_digest: ipDigest,
    details: { answered: result.ok },
  });

  if (!result.ok) {
    await releaseAiBudgetHold(budgetHold.holdId);
    // Surface the precise failure reason in the API payload (debug, never
    // shown in UI) and in server logs so a "Groq key set but still failing"
    // report is diagnosable from Vercel function logs alone:
    // not_configured = env not visible to the function (wrong Vercel
    // environment / needs redeploy); ai_unavailable = Groq HTTP/timeout/
    // network error; invalid_output = model returned non-JSON.
    logError("assist.answer_failed", new Error(`reason=${result.reason}`), {
      reason: result.reason,
    });
    return {
      ok: false,
      code: "unavailable",
      message: assistMessage(result.reason, input.lang),
      debug: result.reason,
    };
  }

  try {
    await writeAudit({
      action: AI_ACTIONS.assistAnswered,
      entity: "assist",
      entityId: "",
      details: { model: result.model, inScope: result.inScope, lang: input.lang },
    });
    await releaseAiBudgetHold(budgetHold.holdId);
  } catch (err) {
    logError("assist.audit_write_failed", err);
    await releaseAiBudgetHold(budgetHold.holdId);
  }

  return { ok: true, answer: result.answer, inScope: result.inScope, source: "ai" };
}
