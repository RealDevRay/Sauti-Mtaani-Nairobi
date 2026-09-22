import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseServerClient, createSupabaseServiceClient } from "@/lib/supabase-server";
import { getStaffRoleForUser, roleAtLeast, writeAudit } from "@/lib/staff";
import { suggestThemes, themeSuggestionMessage, type ThemeOption, type ThemeSuggestion, type ThemeSuggestionResult } from "@/lib/ai/theme-suggestion";
import { suggestThemesWithJev } from "@/lib/ai/jev-theme-suggestion";
import { hasAiBudget } from "@/lib/ai/guardrails";
import { AI_ACTIONS } from "@/lib/ai/models";
import { aiDailyCallBudget, isGroqConfigured, isJevConfigured } from "@/lib/env";
import { logError } from "@/lib/observability";

export const dynamic = "force-dynamic";

/**
 * GET /api/admin/themes/suggest?responseId=<uuid>
 *
 * Advisory theme suggestions for one open-text response. AI never tags anything:
 * this endpoint only reads text + taxonomy and returns suggestions. A tag is
 * written exclusively by POST /api/admin/themes after an explicit staff action
 * (which records that staff user in `assigned_by`).
 *
 * Idempotent: a cached suggestion in `ai_suggestions` is returned instead of
 * calling the provider again.
 */
export async function GET(req: Request) {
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

  const responseId = new URL(req.url).searchParams.get("responseId") ?? "";
  if (!z.string().uuid().safeParse(responseId).success) {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }

  const svc = await createSupabaseServiceClient();

  // text_value only — never identity columns.
  const { data: response } = await svc
    .from("responses")
    .select("id, text_value")
    .eq("id", responseId)
    .maybeSingle();
  const text = (response as { text_value?: string | null } | null)?.text_value ?? "";
  if (!response || text.trim().length === 0) {
    return NextResponse.json({ ok: false, message: "No open-text response with that id." }, { status: 404 });
  }

  const { data: themeRows } = await svc.from("open_text_themes").select("slug, display_name").order("slug");
  const themes: ThemeOption[] = (
    (themeRows as unknown as { slug: string; display_name: string }[] | null) ?? []
  ).map((t) => ({ slug: t.slug, displayName: t.display_name }));

  // --- Idempotency: reuse a cached suggestion, never re-call for the same response ---
  try {
    const { data: cached } = await svc
      .from("ai_suggestions")
      .select("suggestions, model")
      .eq("response_id", responseId)
      .maybeSingle();
    const cachedList = (cached as { suggestions?: unknown } | null)?.suggestions;
    if (Array.isArray(cachedList) && cachedList.length > 0) {
      return NextResponse.json({
        ok: true,
        cached: true,
        model: (cached as { model?: string }).model ?? null,
        scrubbed: false,
        suggestions: cachedList as ThemeSuggestion[],
      });
    }
  } catch {
    // ai_suggestions missing (migration 002 not applied): continue without cache.
  }

  if (!isJevConfigured() && !isGroqConfigured()) {
    return NextResponse.json(
      { ok: false, reason: "not_configured", message: themeSuggestionMessage("not_configured") },
      { status: 200 }
    );
  }

  if (!(await hasAiBudget(aiDailyCallBudget()))) {
    return NextResponse.json(
      {
        ok: false,
        reason: "budget_exhausted",
        message: "AI assist is paused for today (daily limit reached). Tag responses manually.",
      },
      { status: 200 }
    );
  }

  // Jev (TypeSafe's System One model) is the preferred classifier for this
  // fixed-taxonomy task when configured: one Choice question, one request, a
  // full probability distribution back — no chat-mode JSON parsing needed.
  // Groq remains the fallback (and the only path) when TYPESAFE_API_KEY is unset,
  // or if Jev's call itself fails at runtime.
  let result: ThemeSuggestionResult = { ok: false, reason: "not_configured" };
  if (isJevConfigured()) {
    result = await suggestThemesWithJev({ text, themes });
  }
  if (!result.ok && isGroqConfigured()) {
    result = await suggestThemes({ text, themes });
  }
  if (!result.ok) {
    return NextResponse.json(
      { ok: false, reason: result.reason, message: themeSuggestionMessage(result.reason) },
      { status: 200 }
    );
  }

  // Best-effort cache + audit. Never include the response text or identity here.
  try {
    await svc.from("ai_suggestions").upsert(
      {
        response_id: responseId,
        model: result.model,
        suggestions: result.suggestions,
        scrubbed: result.scrubbed,
      },
      { onConflict: "response_id" }
    );
  } catch (err) {
    logError("ai.suggestions.cache_failed", err, { model: result.model });
  }
  await writeAudit({
    actorUserId: user.id,
    action: AI_ACTIONS.themeSuggested,
    entity: "responses",
    entityId: responseId,
    details: { model: result.model, count: result.suggestions.length, scrubbed: result.scrubbed },
  });

  return NextResponse.json({
    ok: true,
    cached: false,
    model: result.model,
    scrubbed: result.scrubbed,
    suggestions: result.suggestions,
  });
}
