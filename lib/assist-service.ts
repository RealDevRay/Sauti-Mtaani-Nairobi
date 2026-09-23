import { createSupabaseServiceClient } from "./supabase-server";
import { digestForRateLimit } from "./network";
import { hasAiBudget } from "./ai/guardrails";
import { aiDailyCallBudget } from "./env";
import { AI_ACTIONS } from "./ai/models";
import { answerResidentQuestion, assistMessage, type AssistLang } from "./ai/resident-assist";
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
  | { ok: true; answer: string; inScope: boolean }
  | { ok: false; code: "rate_limited" | "unavailable" | "invalid"; message: string };

const RATE_LIMIT_EVENT = "assist_rate_limited";
const QUERY_EVENT = "assist_query";
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

export async function askAssistant(input: {
  question: string;
  lang: AssistLang;
  normalizedIp: string | null;
}): Promise<AskAssistantResult> {
  const question = (input.question ?? "").trim();
  if (question.length === 0 || [...question].length > 300) {
    return { ok: false, code: "invalid", message: assistMessage("empty_question", input.lang) };
  }

  const ipSalt = process.env.IP_HASH_SALT;
  if (!ipSalt) {
    return { ok: false, code: "unavailable", message: assistMessage("ai_unavailable", input.lang) };
  }
  const ipDigest = digestForRateLimit(input.normalizedIp, ipSalt);

  // Fail CLOSED on the public assist path: no DB, no AI. This is the one AI
  // surface an unauthenticated visitor can reach, so a Supabase outage must
  // not convert it into an unmetered public proxy. Staff-only AI routes keep
  // failing open (caller already authenticated + role-checked) — see guardrails.
  // The local-dev bypass is an explicit "not configured" check, not an inferred
  // client-construction failure, so "Supabase is down" can't be mistaken for it.
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return { ok: false, code: "unavailable", message: assistMessage("ai_unavailable", input.lang) };
  }
  let sb;
  try {
    sb = await createSupabaseServiceClient();
  } catch {
    return { ok: false, code: "unavailable", message: assistMessage("ai_unavailable", input.lang) };
  }

  if (sb) {
    const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
    const maxPer10Min = Number(process.env.ASSIST_MAX_PER_10MIN ?? 6);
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
    return { ok: false, code: "unavailable", message: assistMessage("ai_unavailable", input.lang) };
  }

  const result = await answerResidentQuestion({ question, lang: input.lang });

  if (sb) {
    await sb.from("security_events").insert({
      event_type: QUERY_EVENT,
      ip_digest: ipDigest,
      details: { answered: result.ok },
    });
  }

  if (!result.ok) {
    return { ok: false, code: "unavailable", message: assistMessage(result.reason, input.lang) };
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

  return { ok: true, answer: result.answer, inScope: result.inScope };
}
