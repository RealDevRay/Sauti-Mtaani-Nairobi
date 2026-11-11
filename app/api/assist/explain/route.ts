import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { extractTrustedClientIp, digestForRateLimit } from "@/lib/network";
import { createSupabaseServiceClient } from "@/lib/supabase-server";
import { getPublicAggregate } from "@/lib/aggregates";
import { getPublicThreshold } from "@/lib/threshold";
import { getPoll } from "@/lib/polls";
import { getWardInfo } from "@/lib/nairobi-wards";
import { explainResults, buildExplainerFallback } from "@/lib/ai/results-explainer";
import { buildExplainerInput } from "@/lib/explain-payload";
import { RATE_LIMIT_LANES, reserveRateLimit, RATE_LIMIT_DEFAULTS, retryAfterHeader } from "@/lib/rate-limit";
import { aiDailyCallBudget, isGroqConfigured } from "@/lib/env";
import { releaseAiBudgetHold, reserveAiBudget } from "@/lib/ai/guardrails";
import { writeAudit } from "@/lib/staff";
import { AI_ACTIONS } from "@/lib/ai/models";
import { logWarn } from "@/lib/observability";

const bodySchema = z.object({
  pollId: z.string().uuid(),
  lang: z.enum(["en", "sw"]).default("en"),
  wardSlug: z.string().max(80).optional(),
});

const QUERY_EVENT = "explain_query";
const RATE_LIMIT_EVENT = "explain_rate_limited";

/**
 * POST /api/assist/explain — resident-facing results explainer.
 * Always returns plain-language copy when aggregates exist; AI is optional.
 */
export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }

  const ipSalt = process.env.IP_HASH_SALT;
  if (!ipSalt || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json({ ok: false, message: "Service unavailable." }, { status: 503 });
  }

  const normalizedIp = extractTrustedClientIp(headers(), process.env);
  const ipDigest = digestForRateLimit(normalizedIp, ipSalt);

  try {
    const sb = await createSupabaseServiceClient();
    const explainLimits = RATE_LIMIT_DEFAULTS.explain;
    const max = Number(process.env[explainLimits.envMax] ?? explainLimits.defaultMax);
    const reserved = await reserveRateLimit(sb, {
      lane: RATE_LIMIT_LANES.explain,
      ipDigest,
      max,
      windowSeconds: explainLimits.windowSeconds,
    });
    if (reserved === null) {
      logWarn("assist.explain.rate_meter_degraded", "reserve_rate_limit unreadable; continuing", {
        lane: RATE_LIMIT_LANES.explain,
      });
    } else if (!reserved.allowed) {
      await sb.from("security_events").insert({
        event_type: RATE_LIMIT_EVENT,
        ip_digest: ipDigest,
        details: { lane: RATE_LIMIT_LANES.explain },
      });
      const res = NextResponse.json(
        { ok: false, code: "rate_limited", message: "Too many requests. Please try again later." },
        { status: 429 }
      );
      Object.entries(retryAfterHeader(reserved.retryAfter)).forEach(([k, v]) => res.headers.set(k, v));
      return res;
    }
  } catch {
    logWarn("assist.explain.rate_meter_degraded", "rate limit prelude failed; continuing", {});
  }

  const poll = await getPoll(parsed.data.pollId);
  if (!poll) return NextResponse.json({ ok: false, message: "Unknown poll." }, { status: 404 });

  let agg = null;
  try {
    const threshold = await getPublicThreshold();
    agg = await getPublicAggregate(parsed.data.pollId, threshold);
  } catch {
    agg = null;
  }
  if (!agg) {
    return NextResponse.json({ ok: false, message: "Results unavailable right now." }, { status: 503 });
  }

  const wardInfo = parsed.data.wardSlug ? getWardInfo(parsed.data.wardSlug) : null;
  const explainerInput = buildExplainerInput(
    poll,
    agg,
    parsed.data.lang,
    wardInfo ? { name: wardInfo.name, constituency: wardInfo.constituency } : null
  );

  let budgetHoldId: string | null = null;
  let budgetExhausted = false;
  if (isGroqConfigured()) {
    const hold = await reserveAiBudget(aiDailyCallBudget(), false);
    if (hold.ok) budgetHoldId = hold.holdId;
    else if (hold.reason === "exhausted") budgetExhausted = true;
  }

  const result = budgetExhausted
    ? ({ ok: true as const, ...buildExplainerFallback(explainerInput), source: "fallback" as const })
    : await explainResults(explainerInput);
  if (!result.ok) {
    await releaseAiBudgetHold(budgetHoldId);
    const f = buildExplainerFallback(explainerInput);
    return NextResponse.json({ ok: true, summary: f.summary, wardLine: f.wardLine, source: "fallback" });
  }

  try {
    const sb = await createSupabaseServiceClient();
    await sb.from("security_events").insert({ event_type: QUERY_EVENT, ip_digest: ipDigest, details: {} });
  } catch { /* metering is best-effort */ }

  if (result.source === "ai" && budgetHoldId) {
    try {
      await writeAudit({
        action: AI_ACTIONS.resultsExplained,
        entity: "poll",
        entityId: parsed.data.pollId,
        details: { lang: parsed.data.lang, model: result.model },
      });
    } finally {
      await releaseAiBudgetHold(budgetHoldId);
    }
  } else {
    await releaseAiBudgetHold(budgetHoldId);
  }

  return NextResponse.json({
    ok: true,
    summary: result.summary,
    wardLine: result.wardLine,
    source: result.source,
  });
}
