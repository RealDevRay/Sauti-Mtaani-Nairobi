import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { getStaffRoleForUser, roleAtLeast, writeAudit } from "@/lib/staff";
import { summarizePollThemes, summaryMessage } from "@/lib/ai/summary";
import { hasAiBudget } from "@/lib/ai/guardrails";
import { AI_ACTIONS } from "@/lib/ai/models";
import { aiDailyCallBudget, isGroqConfigured } from "@/lib/env";
import { getPublicAggregate } from "@/lib/aggregates";
import { getPoll } from "@/lib/polls";
import { METHODOLOGY_TEXT } from "@/lib/consent";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/ai/summary — staff-only plain-language briefing note.
 *
 * Input is strictly aggregate (already small-cell suppressed). No raw resident
 * text and no identity fields are ever part of the prompt.
 */
export async function POST(req: Request) {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
    return NextResponse.json({ ok: false, message: "Backend not configured." }, { status: 501 });
  }
  const sb = createSupabaseServerClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ ok: false, message: "Unauthorized." }, { status: 401 });
  const role = await getStaffRoleForUser(user.id, user.email ?? null);
  if (!roleAtLeast(role, "editor")) {
    return NextResponse.json({ ok: false, message: "Insufficient privilege." }, { status: 403 });
  }

  const parsed = z.object({ pollId: z.string().uuid() }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });

  const poll = await getPoll(parsed.data.pollId);
  if (!poll) return NextResponse.json({ ok: false, message: "Unknown poll." }, { status: 404 });

  if (!isGroqConfigured()) {
    return NextResponse.json(
      { ok: false, reason: "not_configured", message: summaryMessage("not_configured") },
      { status: 200 }
    );
  }
  if (!(await hasAiBudget(aiDailyCallBudget()))) {
    return NextResponse.json(
      { ok: false, reason: "budget_exhausted", message: "AI assist is paused for today (daily limit reached)." },
      { status: 200 }
    );
  }

  const agg = await getPublicAggregate(parsed.data.pollId, 10);
  if (!agg) return NextResponse.json({ ok: false, message: "No data for that poll." }, { status: 404 });

  const result = await summarizePollThemes({
    pollTitle: poll.title,
    acceptedCount: agg.acceptedCount,
    themes: agg.themes.map((t) => ({ displayName: t.displayName, n: t.n })),
  });
  if (!result.ok) {
    return NextResponse.json({ ok: false, reason: result.reason, message: summaryMessage(result.reason) }, { status: 200 });
  }

  await writeAudit({
    actorUserId: user.id,
    action: AI_ACTIONS.summaryGenerated,
    entity: "polls",
    entityId: parsed.data.pollId,
    details: { model: result.model, themeCount: agg.themes.length },
  });

  return NextResponse.json({
    ok: true,
    summary: result.summary,
    model: result.model,
    // The drafted note must always carry the methodology caveat back to the reader.
    methodology: METHODOLOGY_TEXT,
  });
}
