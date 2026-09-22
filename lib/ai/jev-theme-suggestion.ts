import { choice } from "@typesafe-ai/sdk";
import { getJevClient } from "./jev-client";
import { scanSensitive } from "./pii";
import { logError } from "../observability";
import type { ThemeOption, ThemeSuggestion, ThemeSuggestionResult } from "./theme-suggestion";

/**
 * Theme suggestion for `/admin/review`, powered by Jev (TypeSafe's System One
 * model) instead of a chat LLM.
 *
 * Why Jev fits this task: classifying one open-text answer into a fixed theme
 * taxonomy is exactly a Choice question — "one of a defined set" — so this asks
 * a single Choice with every theme as a criterion and reads the full probability
 * distribution back, rather than asking a chat model to emit a JSON array and
 * hoping it stays inside the taxonomy (see `theme-suggestion.ts`'s Groq path,
 * which remains the fallback when `TYPESAFE_API_KEY` is unset).
 *
 * Privacy contract (do not weaken) — identical to `theme-suggestion.ts`:
 * - `state` sent to Jev is ONLY the response's `text_value`, scrubbed of obvious
 *   phone/ID/email patterns. Never a voter id, name, ward, digest, or timestamp.
 * - This module performs NO database writes and cannot tag anything by itself.
 *   A suggestion becomes a `response_theme_assignments` row only when a staff
 *   user confirms it via POST /api/admin/themes.
 */

const MAX_SUGGESTIONS = 3;
const MAX_TEXT_CHARS = 500;

export async function suggestThemesWithJev(input: {
  text: string;
  themes: ThemeOption[];
}): Promise<ThemeSuggestionResult> {
  const text = (input?.text ?? "").trim();
  if (text.length === 0) return { ok: false, reason: "empty_text" };
  if (!input.themes || input.themes.length === 0) return { ok: false, reason: "no_taxonomy" };

  const client = getJevClient();
  if (!client) return { ok: false, reason: "not_configured" };

  const scan = scanSensitive(text);
  const safeText = scan.redacted.slice(0, MAX_TEXT_CHARS);

  const criteria: Record<string, string> = {};
  for (const t of input.themes) criteria[t.slug] = t.displayName;

  try {
    const { answers, model } = await client.systemOne({
      state: safeText,
      questions: {
        theme: choice(
          "Which theme best matches this anonymous Nairobi resident's feedback? " +
            "Never repeat, quote or summarise the feedback text in your reasoning.",
          criteria
        ),
      },
    });

    const answer = answers.theme;
    const byslug = new Map(input.themes.map((t) => [t.slug, t.displayName]));

    // Choice returns a probability for every option in one shot — rank them
    // rather than relying only on the single top `choice`, so the reviewer
    // sees the same "top N with confidence" shape the Groq path returns.
    const ranked = Object.entries(answer.probabilities)
      .filter(([slug, p]) => byslug.has(slug) && p > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, MAX_SUGGESTIONS);

    if (ranked.length === 0) return { ok: false, reason: "invalid_output" };

    const suggestions: ThemeSuggestion[] = ranked.map(([slug, p]) => ({
      slug,
      displayName: byslug.get(slug) as string,
      confidence: Math.round(p * 100) / 100,
    }));

    return { ok: true, suggestions, model, scrubbed: scan.any };
  } catch (err) {
    logError("ai.jev.theme_suggestion_failed", err);
    return { ok: false, reason: "ai_unavailable" };
  }
}
