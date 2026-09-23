import { createSupabaseServiceClient } from "./supabase-server";
import { logError } from "./observability";
import type { ThemeSuggestion } from "./ai/theme-suggestion";
import type { ModerationCategory } from "./ai/moderation";

/**
 * Open-text review queue loader.
 *
 * Identity rule: the SELECT below deliberately reads only the response text, the
 * question prompt, the poll title and the theme taxonomy. Respondent name, voter
 * id, ward, digests, consent timestamps and security fields are never selected —
 * there is nothing to leak into the staff UI or into an AI prompt.
 */

export interface ReviewQueueItem {
  id: string;
  text: string;
  pollTitle: string;
  questionPrompt: string;
  assignedThemeIds: string[];
  /** Cached AI suggestions (empty when none cached yet). */
  suggestions: (ThemeSuggestion & { cached: boolean })[];
  moderation: {
    flagged: boolean;
    categories: ModerationCategory[];
    source: string;
    reviewed: boolean;
  } | null;
}

export interface ReviewQueue {
  items: ReviewQueueItem[];
  themes: { id: string; slug: string; displayName: string }[];
}

const MAX_ITEMS = 50;

export async function loadReviewQueue(): Promise<ReviewQueue> {
  const empty: ReviewQueue = { items: [], themes: [] };
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return empty;

  try {
    const sb = await createSupabaseServiceClient();
    const { data: themeRows } = await sb
      .from("open_text_themes")
      .select("id, slug, display_name")
      .order("slug");
    const themes = (
      (themeRows as unknown as { id: string; slug: string; display_name: string }[] | null) ?? []
    ).map((t) => ({ id: t.id, slug: t.slug, displayName: t.display_name }));

    // NOTE: respondent identity is NEVER selected alongside text.
    const { data: rows } = await sb
      .from("responses")
      .select("id, text_value, questions!inner(prompt, poll_id, polls!inner(title))")
      .not("text_value", "is", null)
      .order("created_at", { ascending: false })
      .limit(MAX_ITEMS);

    const typed = ((rows as unknown as {
      id: string;
      text_value: string;
      questions: { prompt: string; polls: { title: string } };
    }[] | null) ?? []).filter((r) => (r.text_value ?? "").trim().length > 0);

    if (typed.length === 0) return { items: [], themes };

    const ids = typed.map((r) => r.id);

    // AI metadata is optional (migration 002 may not be applied yet).
    const suggestionByResponse = new Map<string, (ThemeSuggestion & { cached: boolean })[]>();
    const flagByResponse = new Map<string, ReviewQueueItem["moderation"]>();
    try {
      const { data: suggestions } = await sb
        .from("ai_suggestions")
        .select("response_id, suggestions")
        .in("response_id", ids);
      for (const s of (suggestions as unknown as { response_id: string; suggestions: unknown }[] | null) ?? []) {
        const list = Array.isArray(s.suggestions) ? (s.suggestions as ThemeSuggestion[]) : [];
        suggestionByResponse.set(
          s.response_id,
          list.map((x) => ({ ...x, cached: true }))
        );
      }
      const { data: flags } = await sb
        .from("moderation_flags")
        .select("response_id, flagged, categories, source, reviewed_at")
        .in("response_id", ids);
      for (const f of (flags as unknown as {
        response_id: string;
        flagged: boolean;
        categories: string[] | null;
        source: string;
        reviewed_at: string | null;
      }[] | null) ?? []) {
        flagByResponse.set(f.response_id, {
          flagged: f.flagged,
          categories: (f.categories ?? []) as ModerationCategory[],
          source: f.source,
          reviewed: Boolean(f.reviewed_at),
        });
      }
    } catch (err) {
      // AI assist tables absent — review queue still works, minus the extra metadata.
      logError("review_queue.ai_metadata_unavailable", err);
    }

    // One query for all assignments, grouped in memory (was one per response).
    const assignedByResponse = new Map<string, string[]>();
    try {
      const { data: allAssigned } = await sb
        .from("response_theme_assignments")
        .select("response_id, theme_id")
        .in("response_id", ids);
      for (const a of (allAssigned as unknown as { response_id: string; theme_id: string }[] | null) ?? []) {
        const list = assignedByResponse.get(a.response_id) ?? [];
        list.push(a.theme_id);
        assignedByResponse.set(a.response_id, list);
      }
    } catch (err) {
      logError("review_queue.assignments_unavailable", err);
    }
    const items: ReviewQueueItem[] = typed.map((r) => ({
      id: r.id,
      text: r.text_value,
      pollTitle: r.questions.polls.title,
      questionPrompt: r.questions.prompt,
      assignedThemeIds: assignedByResponse.get(r.id) ?? [],
      suggestions: suggestionByResponse.get(r.id) ?? [],
      moderation: flagByResponse.get(r.id) ?? null,
    }));
    return { items, themes };
  } catch (err) {
    logError("review_queue.load_failed", err);
    return empty;
  }
}
