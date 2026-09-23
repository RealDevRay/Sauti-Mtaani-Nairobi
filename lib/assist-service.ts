import { createSupabaseServiceClient } from "./supabase-server";
import { digestForRateLimit } from "./network";
import { hasAiBudget } from "./ai/guardrails";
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
  | { ok: false; code: "rate_limited" | "unavailable" | "invalid"; message: string; debug?: string };

const RATE_LIMIT_EVENT = "assist_rate_limited";
const QUERY_EVENT = "assist_query";
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

/**
 * Best-effort in-memory rate bucket for the public assist path when Supabase
 * is unreachable/unconfigured. Never blocks diagnosis: it only counts, and
 * only trips after maxPer10Min hits in this process. Resets on redeploy —
 * acceptable for a fallback (Supabase remains the authoritative meter).
 */
const memHits: number[] = [];

function memAssistHits(): number {
  const now = Date.now();
  while (memHits.length > 0 && memHits[0] <= now - RATE_LIMIT_WINDOW_MS) memHits.shift();
  return memHits.length;
}

function memAssistRecord(): void {
  memHits.push(Date.now());
  while (memHits.length > 200) memHits.shift();
}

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

  // In-memory fallback bucket when Supabase is unreachable/unconfigured, so
  // the public path still has abuse protection but never hard-fails.
  const maxPer10Min = Number(process.env.ASSIST_MAX_PER_10MIN ?? 6);
  if (memAssistHits() >= maxPer10Min) {
    return { ok: false, code: "rate_limited", message: assistMessage("flagged", input.lang) };
  }

  if (sb && ipDigest) {
    const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
    // Count answered queries only: counting RATE_LIMIT_EVENT rows too would
    // let each blocked retry extend its own block indefinitely.
    const { count } = await sb
      .from("security_events")
      .select("id", { count: "exact", head: true })
      .eq("ip_digest", ipDigest)
      .eq("event_type", QUERY_EVENT)
      .gte("created_at", windowStart);
    if ((count ?? 0) >= maxPer10Min) {
      await sb.from("security_events").insert({
        event_type: RATE_LIMIT_EVENT,
        ip_digest: ipDigest,
        details: {},
      });
      return { ok: false, code: "rate_limited", message: assistMessage("flagged", input.lang) };
    }
  }

  const budget = aiDailyCallBudget();
  if (!(await hasAiBudget(budget))) {
    // Genuine budget exhaustion — but surface WHICH gate tripped so Vercel
    // logs distinguish it from a Groq outage or missing env.
    logError("assist.budget_exhausted", new Error(`daily budget ${budget} exhausted`));
    return {
      ok: false,
      code: "unavailable",
      message: assistMessage("ai_unavailable", input.lang),
      debug: "budget_exhausted",
    };
  }

  // Record the attempt in the fallback bucket BEFORE the outbound call so a
  // retry storm can't bypass the limit when Supabase is down.
  memAssistRecord();
  const result = await answerResidentQuestion({ question, lang: input.lang });

  if (sb && ipDigest) {
    await sb.from("security_events").insert({
      event_type: QUERY_EVENT,
      ip_digest: ipDigest,
      details: { answered: result.ok },
    });
  }

  if (!result.ok) {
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
  } catch (err) {
    logError("assist.audit_write_failed", err);
  }

  return { ok: true, answer: result.answer, inScope: result.inScope, source: "ai" };
}
