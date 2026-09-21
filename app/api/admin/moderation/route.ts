import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase-server";
import { getStaffRole, roleAtLeast, writeAudit } from "@/lib/staff";
import { moderateOpenText } from "@/lib/ai/moderation";
import { hasAiBudget } from "@/lib/ai/guardrails";
import { AI_ACTIONS } from "@/lib/ai/models";
import { aiDailyCallBudget } from "@/lib/env";
import { logError } from "@/lib/observability";

export const dynamic = "force-dynamic";

const idSchema = z.object({ responseId: z.string().uuid() });

async function guard(min: "editor" | "admin") {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return { error: NextResponse.json({ ok: false, message: "Backend not configured." }, { status: 501 }) };
  }
  const sb = createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return { error: NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 }) };
  const role = await getStaffRole(user.id);
  if (!roleAtLeast(role, min)) {
    return { error: NextResponse.json({ ok: false, message: "Insufficient privilege." }, { status: 403 }) };
  }
  return { userId: user.id };
}

/**
 * POST /api/admin/moderation — run the advisory moderation check on one response.
 * PATCH /api/admin/moderation — record a staff disposition of an existing flag.
 *
 * The flag is advisory: it never changes what the public can read.
 */
export async function POST(req: Request) {
  const auth = await guard("editor");
  if ("error" in auth) return auth.error;

  const parsed = idSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });

  const svc = await createSupabaseServiceClient();
  const { data: response } = await svc
    .from("responses")
    .select("id, text_value")
    .eq("id", parsed.data.responseId)
    .maybeSingle();
  const text = (response as { text_value?: string | null } | null)?.text_value ?? "";
  if (!response || text.trim().length === 0) {
    return NextResponse.json({ ok: false, message: "No open-text response with that id." }, { status: 404 });
  }

  if (!(await hasAiBudget(aiDailyCallBudget()))) {
    return NextResponse.json(
      { ok: false, reason: "budget_exhausted", message: "AI assist is paused for today (daily limit reached)." },
      { status: 200 }
    );
  }

  const verdict = await moderateOpenText({ text });

  try {
    await svc.from("moderation_flags").upsert(
      {
        response_id: parsed.data.responseId,
        flagged: verdict.flagged,
        categories: verdict.categories,
        source: verdict.source,
        model: verdict.model,
      },
      { onConflict: "response_id" }
    );
  } catch (err) {
    // Table absent (migration 002 not applied) — verdict still returned to staff.
    logError("ai.moderation.store_failed", err);
  }

  await writeAudit({
    actorUserId: auth.userId,
    action: AI_ACTIONS.moderationChecked,
    entity: "responses",
    entityId: parsed.data.responseId,
    details: { flagged: verdict.flagged, categories: verdict.categories, source: verdict.source },
  });

  return NextResponse.json({ ok: true, verdict });
}

export async function PATCH(req: Request) {
  const auth = await guard("editor");
  if ("error" in auth) return auth.error;

  const parsed = z
    .object({ responseId: z.string().uuid(), decision: z.enum(["dismissed", "actioned"]) })
    .safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });

  const svc = await createSupabaseServiceClient();
  const { error } = await svc
    .from("moderation_flags")
    .update({
      reviewed_by: auth.userId,
      reviewed_at: new Date().toISOString(),
      review_decision: parsed.data.decision,
    })
    .eq("response_id", parsed.data.responseId);
  if (error) return NextResponse.json({ ok: false, message: "Could not record your review." }, { status: 500 });

  await writeAudit({
    actorUserId: auth.userId,
    action: "moderation_flag_reviewed",
    entity: "responses",
    entityId: parsed.data.responseId,
    details: { decision: parsed.data.decision },
  });
  return NextResponse.json({ ok: true });
}
