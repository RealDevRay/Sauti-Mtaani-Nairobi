import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { z } from "zod";
import { extractTrustedClientIp, digestForRateLimit } from "@/lib/network";
import { createSupabaseServiceClient } from "@/lib/supabase-server";
import { getPublicAggregate } from "@/lib/aggregates";
import { getPublicThreshold } from "@/lib/threshold";
import { getPoll } from "@/lib/polls";
import { getWardInfo } from "@/lib/nairobi-wards";
import { explainResults } from "@/lib/ai/results-explainer";
import { RATE_LIMIT_LANES, reserveRateLimit, RATE_LIMIT_DEFAULTS, retryAfterHeader } from "@/lib/rate-limit";
import { aiDailyCallBudget, isGroqConfigured } from "@/lib/env";
import { releaseAiBudgetHold, reserveAiBudget } from "@/lib/ai/guardrails";
import { writeAudit } from "@/lib/staff";
import { AI_ACTIONS } from "@/lib/ai/models";

const bodySchema = z.object({
  pollId: z.string().uuid(),
  lang: z.enum(["en", "sw"]).default("en"),
  // The reader's own ward (for one optional relevant line). Validated against
  // reference data; never stored, never joined to other residents' rows.
  wardSlug: z.string().max(80).optional(),
});

const QUERY_EVENT = "explain_query";
const RATE_LIMIT_EVENT = "explain_rate_limited";

/**
 * POST /api/assist/explain — resident-facing results explainer.
 * Aggregate counts only (already suppressed); per-reader ward line uses the
 * reader's own ward slug alone. Rate-limited per IP digest like Ask-assistant.
 */
export async function POST(req: Request) {
  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }
  const normalizedIp = extractTrustedClientIp(headers(), process.env);
  const ipSalt = process.env.IP_HASH_SALT;
  if (!ipSalt || !process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json({ ok: false, message: "Service unavailable." }, { status: 503 });
  }
  const ipDigest = digestForRateLimit(normalizedIp, ipSalt);
  let rateLimitSb: Awaited<ReturnType<typeof createSupabaseServiceClient>> | null = null;
  try {
    rateLimitSb = await createSupabaseServiceClient();
    const explainLimits = RATE_LIMIT_DEFAULTS.explain;
    const max = Number(process.env[explainLimits.envMax] ?? explainLimits.defaultMax);
    const reserved = await reserveRateLimit(rateLimitSb, {
      lane: RATE_LIMIT_LANES.explain,
      ipDigest,
      max,
      windowSeconds: explainLimits.windowSeconds,
    });
    if (!reserved) {
      return NextResponse.json({ ok: false, message: "Service unavailable." }, { status: 503 });
    }
    if (!reserved.allowed) {
      await rateLimitSb.from("security_events").insert({
        event_type: RATE_LIMIT_EVENT,
        ip_digest: ipDigest,
        details: { lane: RATE_LIMIT_LANES.explain },
      });
      const res = NextResponse.json(
        { ok: false, message: "Too many requests. Please try again later." },
        { status: 429 }
      );
      Object.entries(retryAfterHeader(reserved.retryAfter)).forEach(([k, v]) => res.headers.set(k, v));
      return res;
    }
  } catch {
    return NextResponse.json({ ok: false, message: "Service unavailable." }, { status: 503 });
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
  if (!agg) return NextResponse.json({ ok: false, message: "Results unavailable right now." }, { status: 503 });

  const ward = parsed.data.wardSlug ? getWardInfo(parsed.data.wardSlug) : null;

  let budgetHoldId: string | null = null;
  if (isGroqConfigured()) {
    const hold = await reserveAiBudget(aiDailyCallBudget(), true);
    if (!hold.ok) {
      return NextResponse.json({ ok: false, message: "Could not explain these results right now." }, { status: 503 });
    }
    budgetHoldId = hold.holdId;
  }

  const result = await explainResults({
    pollTitle: poll.title,
    acceptedCount: agg.acceptedCount,
    lang: parsed.data.lang,
    wardName: ward?.name ?? null,
    constituency: ward?.constituency ?? null,
    choices: poll.questions
      .filter((q) => q.type === "single_choice" || q.type === "multi_choice")
      .map((q) => ({
        prompt: q.prompt,
        options: q.options.map((o) => {
          const found = agg!.choiceCounts.find((c) => c.questionId === q.id && c.optionId === o.id);
          return { label: o.label, count: found ? found.suppressed : 0 };
        }),
      })),
    ratings: poll.questions
      .filter((q) => q.type === "star_rating" || q.type === "emoji_scale")
      .map((q) => ({
        prompt: q.prompt,
        values: [1, 2, 3, 4, 5].map((v) => {
          const found = agg!.ratingCounts.find((r) => r.questionId === q.id && r.ratingValue === v);
          return { value: v, count: found ? found.suppressed : 0 };
        }),
      })),
    themes: agg.themes.map((t) => ({ displayName: t.displayName, count: t.n })),
  });

  try {
    const sb = await createSupabaseServiceClient();
    await sb.from("security_events").insert({ event_type: QUERY_EVENT, ip_digest: ipDigest, details: {} });
  } catch { /* metering is best-effort */ }

  if (!result.ok) {
    await releaseAiBudgetHold(budgetHoldId);
    return NextResponse.json({ ok: false, message: "Could not explain these results right now." }, { status: 503 });
  }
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
  return NextResponse.json({ ok: true, summary: result.summary, wardLine: result.wardLine, source: result.source });
}
