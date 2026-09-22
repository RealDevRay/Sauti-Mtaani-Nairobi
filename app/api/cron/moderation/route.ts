import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase-server";
import { writeAudit } from "@/lib/staff";
import { moderateOpenText } from "@/lib/ai/moderation";
import { AI_ACTIONS } from "@/lib/ai/models";
import { aiDailyCallBudget } from "@/lib/env";
import { hasAiBudget } from "@/lib/ai/guardrails";
import { logError, logInfo } from "@/lib/observability";

export const dynamic = "force-dynamic";

const BATCH_SIZE = 10;
const LOOKBACK = 50;

/**
 * Scheduled moderation pre-filter.
 *
 * Call this from a scheduler (Vercel Cron via vercel.json, Supabase pg_cron +
 * http extension, or a manual ops curl) with the CRON_SECRET. Vercel Cron sends
 * `authorization: Bearer $CRON_SECRET` automatically when CRON_SECRET is set as
 * an environment variable — no extra configuration needed:
 *
 *   curl -X POST https://<site>/api/cron/moderation \
 *     -H "authorization: Bearer $CRON_SECRET"
 *
 * Auth fails closed: with no CRON_SECRET configured the endpoint returns 501 and
 * does no work, so it can never be used as an unauthenticated cost amplifier.
 * Only response text is read; identity columns are never selected.
 */
function authorize(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization") ?? "";
  const bearer = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  const alt = req.headers.get("x-cron-secret") ?? "";
  return bearer === secret || alt === secret;
}

async function run() {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ ok: false, message: "Scheduled moderation is not configured." }, { status: 501 });
  }
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json({ ok: false, message: "Backend not configured." }, { status: 501 });
  }

  const svc = await createSupabaseServiceClient();
  const { data: rows } = await svc
    .from("responses")
    .select("id, text_value")
    .not("text_value", "is", null)
    .order("created_at", { ascending: false })
    .limit(LOOKBACK);
  const candidates = ((rows as unknown as { id: string; text_value: string }[] | null) ?? []).filter(
    (r) => (r.text_value ?? "").trim().length > 0
  );
  if (candidates.length === 0) {
    return NextResponse.json({ ok: true, processed: 0, flagged: 0 });
  }

  // Skip responses already checked (one row per response = idempotent).
  const checked = new Set<string>();
  try {
    const { data: existing } = await svc
      .from("moderation_flags")
      .select("response_id")
      .in("response_id", candidates.map((c) => c.id));
    for (const e of (existing as { response_id: string }[] | null) ?? []) checked.add(e.response_id);
  } catch (err) {
    // Table/route unavailable: report the dependency instead of silently doing nothing.
    logError("cron.moderation.flags_unavailable", err);
    return NextResponse.json(
      { ok: false, message: "Moderation storage is unavailable. Apply supabase/migrations/002_ai_assist.sql." },
      { status: 501 }
    );
  }

  const todo = candidates.filter((c) => !checked.has(c.id)).slice(0, BATCH_SIZE);
  if (todo.length === 0) {
    return NextResponse.json({ ok: true, processed: 0, flagged: 0 });
  }
  if (!(await hasAiBudget(aiDailyCallBudget()))) {
    return NextResponse.json({ ok: false, reason: "budget_exhausted", message: "Daily AI call budget reached." }, { status: 200 });
  }

  let processed = 0;
  let flagged = 0;
  for (const item of todo) {
    const verdict = await moderateOpenText({ text: item.text_value });
    const { error } = await svc.from("moderation_flags").upsert(
      {
        response_id: item.id,
        flagged: verdict.flagged,
        categories: verdict.categories,
        source: verdict.source,
        model: verdict.model,
      },
      { onConflict: "response_id" }
    );
    if (error) {
      logError("cron.moderation.store_failed", error, { source: verdict.source });
      continue;
    }
    processed += 1;
    if (verdict.flagged) flagged += 1;
    // One audit row per call keeps the daily budget meter honest.
    await writeAudit({
      action: AI_ACTIONS.moderationChecked,
      entity: "responses",
      entityId: item.id,
      details: { flagged: verdict.flagged, source: verdict.source, scheduled: true },
    });
  }

  logInfo("cron.moderation.completed", "Moderation batch finished", { processed, flagged });
  return NextResponse.json({ ok: true, processed, flagged });
}

export async function POST(req: Request) {
  if (!authorize(req)) {
    return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  }
  return run();
}

/** Some schedulers can only issue GET; the secret check is identical. */
export async function GET(req: Request) {
  return POST(req);
}
